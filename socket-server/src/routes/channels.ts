import { Router, Response } from "express";
import { z } from "zod";
import { ChannelType, SpaceMemberRole, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

const createChannelSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    topic: z.string().trim().max(250).optional(),
    type: z.enum(["TEXT", "VOICE", "NOTICE"]).default("TEXT"),
    category: z.string().trim().min(1).max(50).default("General"),
    isPrivate: z.boolean().default(false),
  })
  .strict();

router.post(
  "/spaces/:spaceId/channels",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const spaceId = paramStr(req.params.spaceId);
      const parsed = createChannelSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid channel input", details: parsed.error.flatten() });
        return;
      }

      const membership = await prisma.spaceMember.findUnique({
        where: { spaceId_userId: { spaceId, userId: req.user!.id } },
      });

      if (!membership) {
        res.status(403).json({ error: "Not a member of this space" });
        return;
      }

      const canManageSpace =
        membership.role === SpaceMemberRole.OWNER ||
        membership.role === SpaceMemberRole.MODERATOR ||
        req.user!.role === UserRole.FACULTY ||
        req.user!.role === UserRole.ADMIN ||
        req.user!.role === UserRole.CR;

      if (!canManageSpace) {
        res.status(403).json({ error: "Insufficient permissions to create channels" });
        return;
      }

      if (
        parsed.data.type === "NOTICE" &&
        req.user!.role !== UserRole.FACULTY &&
        req.user!.role !== UserRole.ADMIN
      ) {
        res.status(403).json({ error: "Only Faculty and Admins can create verified notice channels" });
        return;
      }

      const existingCount = await prisma.channel.count({ where: { spaceId } });
      const formattedName =
        parsed.data.type === "VOICE"
          ? parsed.data.name.trim()
          : parsed.data.name.trim().toLowerCase().replace(/\s+/g, "-");

      const channel = await prisma.channel.create({
        data: {
          spaceId,
          name: formattedName,
          topic: parsed.data.topic?.trim() || null,
          type: parsed.data.type as ChannelType,
          category: parsed.data.category.trim(),
          isPrivate: parsed.data.isPrivate,
          position: existingCount,
        },
      });

      try {
        getIO().to(`space:${spaceId}`).emit("channel:created", { spaceId, channel });
      } catch {
        // Ignore
      }

      res.status(201).json({ channel });
    } catch (err) {
      console.error("Create channel error:", err);
      res.status(500).json({ error: "Failed to create channel" });
    }
  }
);

router.delete(
  "/channels/:channelId",
  requireAuth,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const channelId = paramStr(req.params.channelId);
      const channel = await prisma.channel.findUnique({
        where: { id: channelId },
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

      const canDelete =
        membership.role === SpaceMemberRole.OWNER ||
        req.user!.role === UserRole.FACULTY ||
        req.user!.role === UserRole.ADMIN;

      if (!canDelete) {
        res.status(403).json({ error: "Forbidden" });
        return;
      }

      await prisma.channel.delete({ where: { id: channel.id } });
      try {
        getIO().to(`space:${channel.spaceId}`).emit("channel:deleted", {
          spaceId: channel.spaceId,
          channelId: channel.id,
        });
      } catch {
        // Ignore
      }

      res.json({ ok: true });
    } catch (err) {
      console.error("Delete channel error:", err);
      res.status(500).json({ error: "Failed to delete channel" });
    }
  }
);

export default router;

