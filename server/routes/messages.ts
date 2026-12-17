import { Router, Response } from "express";
import { z } from "zod";
import { ChannelType, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { messageWriteLimiter } from "../middleware/rateLimit";
import { messageInclude, serializeMessage, groupReactions } from "../lib/serializers";
import { safeMediaUrlSchema } from "../lib/urlSafety";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

async function ensureChannelAccess(channelId: string, userId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: { space: true },
  });
  if (!channel) return null;

  const membership = await prisma.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId: channel.spaceId, userId } },
  });
  if (!membership) return { channel, membership: null };

  return { channel, membership };
}

router.post(
  "/channels/:channelId/read",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const access = await ensureChannelAccess(paramStr(req.params.channelId), req.user!.id);
      if (!access) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }
      if (!access.membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      await prisma.channelRead.upsert({
        where: { channelId_userId: { channelId: access.channel.id, userId: req.user!.id } },
        update: { lastReadAt: new Date() },
        create: { channelId: access.channel.id, userId: req.user!.id, lastReadAt: new Date() },
      });
      res.json({ ok: true });
    } catch (err) {
      console.error("Mark channel read error:", err);
      res.status(500).json({ error: "Failed to mark read" });
    }
  }
);

router.get(
  "/channels/:channelId/messages",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const access = await ensureChannelAccess(paramStr(req.params.channelId), req.user!.id);
      if (!access) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }
      if (!access.membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      await prisma.channelRead.upsert({
        where: { channelId_userId: { channelId: access.channel.id, userId: req.user!.id } },
        update: { lastReadAt: new Date() },
        create: { channelId: access.channel.id, userId: req.user!.id, lastReadAt: new Date() },
      });

      const search = (req.query.search as string | undefined)?.trim().slice(0, 120);
      const pinnedOnly = req.query.pinnedOnly === "true";
      const resourcesOnly = req.query.resourcesOnly === "true";

      const messages = await prisma.message.findMany({
        where: {
          channelId: access.channel.id,
          ...(pinnedOnly ? { isPinned: true } : {}),
          ...(resourcesOnly ? { attachmentUrl: { not: null } } : {}),
          ...(search
            ? {
                OR: [
                  { content: { contains: search, mode: "insensitive" } },
                  { attachmentName: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: messageInclude,
        orderBy: { createdAt: "asc" },
        take: 150,
      });

      res.json({ messages: messages.map(serializeMessage) });
    } catch (err) {
      console.error("Fetch messages error:", err);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  }
);

const createMessageSchema = z
  .object({
    content: z.string().max(4000).default(""),
    attachmentUrl: safeMediaUrlSchema,
    attachmentName: z.string().max(150).nullable().optional(),
    attachmentType: z.string().max(100).nullable().optional(),
    attachmentSize: z.number().int().min(0).max(25 * 1024 * 1024).nullable().optional(),
    replyToId: z.string().max(64).nullable().optional(),
  })
  .strict();

router.post(
  "/channels/:channelId/messages",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const access = await ensureChannelAccess(paramStr(req.params.channelId), req.user!.id);
      if (!access) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }
      if (!access.membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      if (
        access.channel.type === ChannelType.NOTICE &&
        req.user!.role !== UserRole.FACULTY &&
        req.user!.role !== UserRole.ADMIN
      ) {
        res.status(403).json({
          error: "Only Faculty and Admins can post in verified notice channels",
        });
        return;
      }

      const parsed = createMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid message", details: parsed.error.flatten() });
        return;
      }

      const content = parsed.data.content.trim();
      if (!content && !parsed.data.attachmentUrl) {
        res.status(400).json({ error: "Message content or attachment is required" });
        return;
      }

      // Prevent cross-channel replyToId IDOR
      if (parsed.data.replyToId) {
        const replyTarget = await prisma.message.findUnique({
          where: { id: parsed.data.replyToId },
          select: { channelId: true },
        });
        if (!replyTarget || replyTarget.channelId !== access.channel.id) {
          res.status(400).json({ error: "Invalid reply target for this channel" });
          return;
        }
      }

      const created = await prisma.message.create({
        data: {
          channelId: access.channel.id,
          senderId: req.user!.id,
          content,
          attachmentUrl: parsed.data.attachmentUrl || null,
          attachmentName: parsed.data.attachmentName || null,
          attachmentType: parsed.data.attachmentType || null,
          attachmentSize: parsed.data.attachmentSize || null,
          replyToId: parsed.data.replyToId || null,
          isSystem: false,
        },
        include: messageInclude,
      });

      await prisma.channelRead.upsert({
        where: { channelId_userId: { channelId: access.channel.id, userId: req.user!.id } },
        update: { lastReadAt: created.createdAt },
        create: { channelId: access.channel.id, userId: req.user!.id, lastReadAt: created.createdAt },
      });

      const serialized = serializeMessage(created);

      try {
        const io = getIO();
        io.to(`channel:${access.channel.id}`).emit("message:new", serialized);
        io.to(`space:${access.channel.spaceId}`).emit("space:unread-bump", {
          spaceId: access.channel.spaceId,
          channelId: access.channel.id,
          senderId: req.user!.id,
        });
        if (access.channel.type === ChannelType.NOTICE) {
          io.to(`space:${access.channel.spaceId}`).emit("notice:new", {
            spaceId: access.channel.spaceId,
            spaceName: access.channel.space.name,
            channelId: access.channel.id,
            message: serialized,
          });
        }
      } catch {
        // Ignore
      }

      res.status(201).json({ message: serialized });
    } catch (err) {
      console.error("Create message error:", err);
      res.status(500).json({ error: "Failed to send message" });
    }
  }
);

const patchMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(4000).optional(),
    isPinned: z.boolean().optional(),
  })
  .strict();

router.patch(
  "/messages/:messageId",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const parsed = patchMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid update payload" });
        return;
      }

      const existing = await prisma.message.findUnique({
        where: { id: paramStr(req.params.messageId) },
        include: { channel: true },
      });

      if (!existing) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: existing.channel.spaceId, userId: req.user!.id } },
      });
      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      if (parsed.data.content !== undefined && existing.senderId !== req.user!.id) {
        res.status(403).json({ error: "You can only edit your own messages" });
        return;
      }

      if (parsed.data.isPinned !== undefined) {
        const canPin =
          req.user!.role === UserRole.CR ||
          req.user!.role === UserRole.FACULTY ||
          req.user!.role === UserRole.ADMIN;
        if (!canPin) {
          res.status(403).json({ error: "Only CR, Faculty, or Admin can pin messages" });
          return;
        }
      }

      const updated = await prisma.message.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.content !== undefined
            ? { content: parsed.data.content, isEdited: true }
            : {}),
          ...(parsed.data.isPinned !== undefined ? { isPinned: parsed.data.isPinned } : {}),
        },
        include: messageInclude,
      });

      const serialized = serializeMessage(updated);
      try {
        getIO().to(`channel:${existing.channelId}`).emit("message:update", serialized);
      } catch {
        // Ignore
      }

      res.json({ message: serialized });
    } catch (err) {
      console.error("Update message error:", err);
      res.status(500).json({ error: "Failed to update message" });
    }
  }
);

router.delete(
  "/messages/:messageId",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const existing = await prisma.message.findUnique({
        where: { id: paramStr(req.params.messageId) },
        include: { channel: true },
      });
      if (!existing) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: existing.channel.spaceId, userId: req.user!.id } },
      });
      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      const canDelete =
        existing.senderId === req.user!.id ||
        req.user!.role === UserRole.CR ||
        req.user!.role === UserRole.FACULTY ||
        req.user!.role === UserRole.ADMIN;

      if (!canDelete) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      await prisma.message.delete({ where: { id: existing.id } });
      try {
        getIO().to(`channel:${existing.channelId}`).emit("message:delete", {
          channelId: existing.channelId,
          messageId: existing.id,
        });
      } catch {
        // Ignore
      }

      res.json({ ok: true });
    } catch (err) {
      console.error("Delete message error:", err);
      res.status(500).json({ error: "Failed to delete message" });
    }
  }
);

const reactionSchema = z.object({ emoji: z.string().trim().min(1).max(16) }).strict();

router.post(
  "/messages/:messageId/reactions",
  messageWriteLimiter,
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const parsed = reactionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Valid emoji required" });
        return;
      }
      const emoji = parsed.data.emoji;

      const msg = await prisma.message.findUnique({
        where: { id: paramStr(req.params.messageId) },
        include: { channel: true },
      });
      if (!msg) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId: msg.channel.spaceId, userId: req.user!.id } },
      });
      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      const existing = await prisma.messageReaction.findUnique({
        where: {
          messageId_userId_emoji: {
            messageId: msg.id,
            userId: req.user!.id,
            emoji,
          },
        },
      });

      if (existing) {
        await prisma.messageReaction.delete({ where: { id: existing.id } });
      } else {
        await prisma.messageReaction.create({
          data: { messageId: msg.id, userId: req.user!.id, emoji },
        });
      }

      const allReactions = await prisma.messageReaction.findMany({
        where: { messageId: msg.id },
        select: { emoji: true, userId: true },
      });

      const grouped = groupReactions(allReactions);

      try {
        getIO().to(`channel:${msg.channelId}`).emit("message:reaction", {
          channelId: msg.channelId,
          messageId: msg.id,
          reactions: grouped,
        });
      } catch {
        // Ignore
      }

      res.json({ reactions: grouped });
    } catch (err) {
      console.error("Toggle reaction error:", err);
      res.status(500).json({ error: "Failed to toggle reaction" });
    }
  }
);

export default router;
