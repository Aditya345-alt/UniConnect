import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { messageWriteLimiter } from "../middleware/rateLimit";
import { dmInclude, serializeDM, userPublicSelect, groupReactions } from "../lib/serializers";
import { safeMediaUrlSchema } from "../lib/urlSafety";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

router.get("/conversations", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const me = req.user!.id;
    const recent = await prisma.directMessage.findMany({
      where: {
        OR: [{ senderId: me }, { receiverId: me }],
      },
      include: {
        sender: { select: userPublicSelect },
        receiver: { select: userPublicSelect },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const convMap = new Map<
      string,
      {
        peer: ReturnType<typeof Object>;
        lastMessage: { content: string; createdAt: Date; senderId: string };
        unreadCount: number;
      }
    >();

    for (const dm of recent) {
      const peer = dm.senderId === me ? dm.receiver : dm.sender;
      if (!convMap.has(peer.id)) {
        convMap.set(peer.id, {
          peer,
          lastMessage: {
            content: dm.content || (dm.attachmentName ? `📎 ${dm.attachmentName}` : ""),
            createdAt: dm.createdAt,
            senderId: dm.senderId,
          },
          unreadCount: 0,
        });
      }
      if (dm.receiverId === me && !dm.readAt) {
        const entry = convMap.get(peer.id)!;
        entry.unreadCount += 1;
      }
    }

    res.json({ conversations: Array.from(convMap.values()) });
  } catch (err) {
    console.error("DM conversations error:", err);
    res.status(500).json({ error: "Failed to load DM conversations" });
  }
});

router.get("/:userId", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const me = req.user!.id;
    const peerId = paramStr(req.params.userId);

    const peer = await prisma.user.findUnique({
      where: { id: peerId },
      select: userPublicSelect,
    });
    if (!peer) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await prisma.directMessage.updateMany({
      where: { senderId: peerId, receiverId: me, readAt: null },
      data: { readAt: new Date() },
    });

    const messages = await prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: me, receiverId: peerId },
          { senderId: peerId, receiverId: me },
        ],
      },
      include: dmInclude,
      orderBy: { createdAt: "asc" },
      take: 150,
    });

    res.json({ peer, messages: messages.map(serializeDM) });
  } catch (err) {
    console.error("DM history error:", err);
    res.status(500).json({ error: "Failed to load direct messages" });
  }
});

const sendDmSchema = z
  .object({
    content: z.string().max(4000).default(""),
    attachmentUrl: safeMediaUrlSchema,
    attachmentName: z.string().max(150).nullable().optional(),
    attachmentType: z.string().max(100).nullable().optional(),
    attachmentSize: z.number().int().min(0).max(25 * 1024 * 1024).nullable().optional(),
    replyToId: z.string().max(64).nullable().optional(),
    isSystem: z.boolean().optional(),
  })
  .strict();

router.post(
  "/:userId",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const me = req.user!.id;
      const peerId = paramStr(req.params.userId);

      if (peerId === me) {
        res.status(400).json({ error: "Cannot send a direct message to yourself" });
        return;
      }

      const peer = await prisma.user.findUnique({
        where: { id: peerId },
        select: { id: true },
      });
      if (!peer) {
        res.status(404).json({ error: "Recipient user not found" });
        return;
      }

      const parsed = sendDmSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid direct message" });
        return;
      }

      const content = parsed.data.content.trim();
      if (!content && !parsed.data.attachmentUrl) {
        res.status(400).json({ error: "Message content or attachment is required" });
        return;
      }

      // Prevent cross-conversation replyToId IDOR
      if (parsed.data.replyToId) {
        const replyTarget = await prisma.directMessage.findUnique({
          where: { id: parsed.data.replyToId },
          select: { senderId: true, receiverId: true },
        });
        const validPair =
          replyTarget &&
          ((replyTarget.senderId === me && replyTarget.receiverId === peerId) ||
            (replyTarget.senderId === peerId && replyTarget.receiverId === me));
        if (!validPair) {
          res.status(400).json({ error: "Invalid reply target for this conversation" });
          return;
        }
      }

      const allowSystem =
        Boolean(parsed.data.isSystem) && content.startsWith("📞 ");

      const dm = await prisma.directMessage.create({
        data: {
          senderId: me,
          receiverId: peerId,
          content,
          attachmentUrl: parsed.data.attachmentUrl || null,
          attachmentName: parsed.data.attachmentName || null,
          attachmentType: parsed.data.attachmentType || null,
          attachmentSize: parsed.data.attachmentSize || null,
          replyToId: parsed.data.replyToId || null,
          isSystem: allowSystem,
        },
        include: dmInclude,
      });

      const serialized = serializeDM(dm);

      try {
        const io = getIO();
        io.to(`user:${peerId}`).emit("dm:new", serialized);
        io.to(`user:${me}`).emit("dm:new", serialized);
      } catch {
        // Ignore
      }

      res.status(201).json({ message: serialized });
    } catch (err) {
      console.error("Send DM error:", err);
      res.status(500).json({ error: "Failed to send direct message" });
    }
  }
);

const patchDmSchema = z.object({ content: z.string().trim().min(1).max(4000) }).strict();

router.patch("/item/:dmId", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const parsed = patchDmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Valid content required" });
      return;
    }

    const existing = await prisma.directMessage.findUnique({
      where: { id: paramStr(req.params.dmId) },
    });
    if (!existing) {
      res.status(404).json({ error: "Message not found" });
      return;
    }
    if (existing.senderId !== req.user!.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const updated = await prisma.directMessage.update({
      where: { id: existing.id },
      data: { content: parsed.data.content, isEdited: true },
      include: dmInclude,
    });

    const serialized = serializeDM(updated);
    try {
      const io = getIO();
      io.to(`user:${existing.senderId}`).emit("dm:update", serialized);
      io.to(`user:${existing.receiverId}`).emit("dm:update", serialized);
    } catch {
      // Ignore
    }

    res.json({ message: serialized });
  } catch (err) {
    console.error("Update DM error:", err);
    res.status(500).json({ error: "Failed to update DM" });
  }
});

router.delete("/item/:dmId", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.directMessage.findUnique({
      where: { id: paramStr(req.params.dmId) },
    });
    if (!existing) {
      res.status(404).json({ error: "Message not found" });
      return;
    }
    if (existing.senderId !== req.user!.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await prisma.directMessage.delete({ where: { id: existing.id } });
    try {
      const io = getIO();
      const payload = {
        dmId: existing.id,
        senderId: existing.senderId,
        receiverId: existing.receiverId,
      };
      io.to(`user:${existing.senderId}`).emit("dm:delete", payload);
      io.to(`user:${existing.receiverId}`).emit("dm:delete", payload);
    } catch {
      // Ignore
    }

    res.json({ ok: true });
  } catch (err) {
    console.error("Delete DM error:", err);
    res.status(500).json({ error: "Failed to delete DM" });
  }
});

const dmReactionSchema = z.object({ emoji: z.string().trim().min(1).max(16) }).strict();

router.post(
  "/item/:dmId/reactions",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const parsed = dmReactionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Valid emoji required" });
        return;
      }
      const emoji = parsed.data.emoji;

      const dm = await prisma.directMessage.findUnique({
        where: { id: paramStr(req.params.dmId) },
      });
      if (!dm) {
        res.status(404).json({ error: "DM not found" });
        return;
      }

      // Strict DM participant check (IDOR prevention)
      if (dm.senderId !== req.user!.id && dm.receiverId !== req.user!.id) {
        res.status(403).json({ error: "Forbidden: not a participant in this DM" });
        return;
      }

      const existing = await prisma.dMReaction.findUnique({
        where: { dmId_userId_emoji: { dmId: dm.id, userId: req.user!.id, emoji } },
      });

      if (existing) {
        await prisma.dMReaction.delete({ where: { id: existing.id } });
      } else {
        await prisma.dMReaction.create({ data: { dmId: dm.id, userId: req.user!.id, emoji } });
      }

      const all = await prisma.dMReaction.findMany({
        where: { dmId: dm.id },
        select: { emoji: true, userId: true },
      });
      const grouped = groupReactions(all);

      try {
        const io = getIO();
        const payload = { dmId: dm.id, reactions: grouped };
        io.to(`user:${dm.senderId}`).emit("dm:reaction", payload);
        io.to(`user:${dm.receiverId}`).emit("dm:reaction", payload);
      } catch {
        // Ignore
      }

      res.json({ reactions: grouped });
    } catch (err) {
      console.error("DM reaction error:", err);
      res.status(500).json({ error: "Failed to toggle reaction" });
    }
  }
);

export default router;
