import { Router, Response } from "express";
import { z } from "zod";
import { ChannelType, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { messageWriteLimiter } from "../middleware/rateLimit";
import { formatPoll, messageInclude, serializeMessage } from "../lib/serializers";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

const createPollSchema = z
  .object({
    question: z.string().trim().min(3).max(240),
    options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
    allowMultiple: z.boolean().default(false),
  })
  .strict();

router.post(
  "/channels/:channelId/polls",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const channel = await prisma.channel.findUnique({
        where: { id: paramStr(req.params.channelId) },
      });
      if (!channel) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: channel.spaceId, userId: req.user!.id } },
      });
      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      if (
        channel.type === ChannelType.NOTICE &&
        req.user!.role !== UserRole.FACULTY &&
        req.user!.role !== UserRole.ADMIN
      ) {
        res.status(403).json({ error: "Only Faculty and Admins can create polls in notice channels" });
        return;
      }

      const parsed = createPollSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid poll data", details: parsed.error.flatten() });
        return;
      }

      const optionsJson = parsed.data.options.map((text, idx) => ({
        id: `opt_${idx + 1}_${Date.now()}`,
        text,
      }));

      const message = await prisma.message.create({
        data: {
          channelId: channel.id,
          senderId: req.user!.id,
          content: `📊 **Poll:** ${parsed.data.question}`,
          poll: {
            create: {
              question: parsed.data.question,
              allowMultiple: parsed.data.allowMultiple,
              options: optionsJson,
            },
          },
        },
        include: messageInclude,
      });

      const serialized = serializeMessage(message);

      try {
        getIO().to(`channel:${channel.id}`).emit("message:new", serialized);
      } catch {
        // Ignore
      }

      res.status(201).json({ message: serialized });
    } catch (err) {
      console.error("Create poll error:", err);
      res.status(500).json({ error: "Failed to create poll" });
    }
  }
);

const voteSchema = z.object({ optionId: z.string().trim().min(1).max(64) }).strict();

router.post(
  "/polls/:pollId/vote",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const parsed = voteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "optionId is required" });
        return;
      }
      const optionId = parsed.data.optionId;

      const poll = await prisma.poll.findUnique({
        where: { id: paramStr(req.params.pollId) },
        include: {
          message: {
            include: { channel: true },
          },
        },
      });
      if (!poll) {
        res.status(404).json({ error: "Poll not found" });
        return;
      }

      // Strict membership check (IDOR prevention)
      const membership = await prisma.spaceMember.findUnique({
        where: {
          spaceId_userId: {
            spaceId: poll.message.channel.spaceId,
            userId: req.user!.id,
          },
        },
      });
      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      const options = Array.isArray(poll.options)
        ? (poll.options as Array<{ id: string; text: string }>)
        : [];
      if (!options.some((o) => o.id === optionId)) {
        res.status(400).json({ error: "Invalid poll option" });
        return;
      }

      const existingSame = await prisma.pollVote.findUnique({
        where: {
          pollId_userId_optionId: {
            pollId: poll.id,
            userId: req.user!.id,
            optionId,
          },
        },
      });

      if (existingSame) {
        await prisma.pollVote.delete({ where: { id: existingSame.id } });
      } else {
        if (!poll.allowMultiple) {
          await prisma.pollVote.deleteMany({
            where: { pollId: poll.id, userId: req.user!.id },
          });
        }
        await prisma.pollVote.create({
          data: {
            pollId: poll.id,
            userId: req.user!.id,
            optionId,
          },
        });
      }

      const updatedPoll = await prisma.poll.findUnique({
        where: { id: poll.id },
        include: { votes: { select: { userId: true, optionId: true } } },
      });

      const formatted = formatPoll(updatedPoll);

      try {
        getIO().to(`channel:${poll.message.channelId}`).emit("poll:update", {
          channelId: poll.message.channelId,
          messageId: poll.messageId,
          poll: formatted,
        });
      } catch {
        // Ignore
      }

      res.json({ poll: formatted });
    } catch (err) {
      console.error("Poll vote error:", err);
      res.status(500).json({ error: "Failed to record vote" });
    }
  }
);

export default router;
