import { Router, Response } from "express";
import { z } from "zod";
import crypto from "crypto";
import { ChannelType, SpaceMemberRole, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { userPublicSelect } from "../lib/serializers";
import { safeMediaUrlSchema } from "../lib/urlSafety";
import { paramStr } from "../lib/params";
import { getVoiceStateForSpace } from "../socket";

const router = Router();

async function attachUnreadCounts(
  userId: string,
  channels: Array<{
    id: string;
    spaceId: string;
    name: string;
    topic: string | null;
    type: ChannelType;
    category: string;
    isPrivate: boolean;
    position: number;
  }>
) {
  if (channels.length === 0) return [];
  const channelIds = channels.map((c) => c.id);

  const reads = await prisma.channelRead.findMany({
    where: { userId, channelId: { in: channelIds } },
  });
  const readMap = new Map(reads.map((r) => [r.channelId, r.lastReadAt]));

  return Promise.all(
    channels.map(async (ch) => {
      if (ch.type === ChannelType.VOICE) return { ...ch, unreadCount: 0 };
      const lastRead = readMap.get(ch.id);
      const unreadCount = await prisma.message.count({
        where: {
          channelId: ch.id,
          senderId: { not: userId },
          ...(lastRead ? { createdAt: { gt: lastRead } } : {}),
        },
      });
      return { ...ch, unreadCount };
    })
  );
}

router.get("/", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const memberships = await prisma.spaceMember.findMany({
      where: { userId: req.user!.id },
      include: {
        space: {
          include: {
            channels: {
              orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            },
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    const spaces = await Promise.all(
      memberships.map(async (m) => ({
        ...m.space,
        channels: await attachUnreadCounts(req.user!.id, m.space.channels),
        mySpaceRole: m.role,
        memberCount: m.space._count.members,
        voiceState: getVoiceStateForSpace(m.space.id),
      }))
    );

    res.json({ spaces });
  } catch (err) {
    console.error("Get spaces error:", err);
    res.status(500).json({ error: "Failed to load spaces" });
  }
});

// Privacy: Never leak invite codes of unjoined spaces in discovery
router.get("/discover", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const spaces = await prisma.space.findMany({
      where: {
        members: {
          none: { userId: req.user!.id },
        },
      },
      select: {
        id: true,
        name: true,
        description: true,
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 25,
    });

    res.json({
      spaces: spaces.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        memberCount: s._count.members,
      })),
    });
  } catch (err) {
    console.error("Discover spaces error:", err);
    res.status(500).json({ error: "Failed to discover spaces" });
  }
});

const createSpaceSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(300).optional(),
    iconUrl: safeMediaUrlSchema,
  })
  .strict();

router.post("/", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const parsed = createSpaceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid space data", details: parsed.error.flatten() });
      return;
    }

    const { name, description, iconUrl } = parsed.data;
    const prefix =
      name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 10) || "SPACE";
    const slugCode = `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const space = await prisma.space.create({
      data: {
        name,
        description: description || `${name} campus space`,
        iconUrl: iconUrl || null,
        ownerId: req.user!.id,
        inviteCode: slugCode,
        members: {
          create: {
            userId: req.user!.id,
            role: SpaceMemberRole.OWNER,
          },
        },
        channels: {
          create: [
            ...(req.user!.role === UserRole.FACULTY || req.user!.role === UserRole.ADMIN
              ? [
                  {
                    name: "official-notices",
                    topic: "Official announcements from Faculty & Admins",
                    type: ChannelType.NOTICE,
                    category: "Announcements",
                    position: 0,
                  },
                ]
              : []),
            {
              name: "general",
              topic: `General discussion for ${name}`,
              type: ChannelType.TEXT,
              category: "Text Channels",
              position: 1,
            },
            {
              name: "Study Lounge",
              topic: "Voice & video collaboration room",
              type: ChannelType.VOICE,
              category: "Voice Lounges",
              position: 2,
            },
          ],
        },
      },
      include: {
        channels: { orderBy: { position: "asc" } },
        _count: { select: { members: true } },
      },
    });

    res.status(201).json({
      space: {
        ...space,
        channels: space.channels.map((c) => ({ ...c, unreadCount: 0 })),
        mySpaceRole: SpaceMemberRole.OWNER,
        memberCount: space._count.members,
        voiceState: {},
      },
    });
  } catch (err) {
    console.error("Create space error:", err);
    res.status(500).json({ error: "Failed to create space" });
  }
});

const joinSpaceSchema = z
  .object({
    inviteCode: z.string().trim().min(2).max(120),
  })
  .strict();

router.post("/join", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const parsed = joinSpaceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Valid invite code is required" });
      return;
    }

    const space = await prisma.space.findUnique({
      where: { inviteCode: parsed.data.inviteCode },
      include: {
        channels: { orderBy: { position: "asc" } },
        _count: { select: { members: true } },
      },
    });

    if (!space) {
      res.status(404).json({ error: "Invalid space invite code" });
      return;
    }

    const existingMembership = await prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId: space.id, userId: req.user!.id } },
    });

    if (!existingMembership) {
      await prisma.spaceMember.create({
        data: {
          spaceId: space.id,
          userId: req.user!.id,
          role: SpaceMemberRole.MEMBER,
        },
      });
    }

    res.json({
      space: {
        ...space,
        channels: await attachUnreadCounts(req.user!.id, space.channels),
        mySpaceRole: existingMembership?.role || SpaceMemberRole.MEMBER,
        memberCount: existingMembership ? space._count.members : space._count.members + 1,
        voiceState: getVoiceStateForSpace(space.id),
      },
    });
  } catch (err) {
    console.error("Join space error:", err);
    res.status(500).json({ error: "Failed to join space" });
  }
});

router.get("/:spaceId/members", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const spaceId = paramStr(req.params.spaceId);
    const membership = await prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId, userId: req.user!.id } },
    });
    if (!membership) {
      res.status(403).json({ error: "You are not a member of this space" });
      return;
    }

    const members = await prisma.spaceMember.findMany({
      where: { spaceId },
      include: {
        user: { select: userPublicSelect },
      },
    });

    res.json({
      members: members.map((m) => ({
        ...m.user,
        spaceRole: m.role,
        joinedAt: m.joinedAt,
      })),
    });
  } catch (err) {
    console.error("Space members error:", err);
    res.status(500).json({ error: "Failed to fetch members" });
  }
});

router.get("/notices/feed", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const memberships = await prisma.spaceMember.findMany({
      where: { userId: req.user!.id },
      select: { spaceId: true },
    });
    const spaceIds = memberships.map((m) => m.spaceId);

    const notices = await prisma.message.findMany({
      where: {
        channel: {
          spaceId: { in: spaceIds },
          type: ChannelType.NOTICE,
        },
      },
      include: {
        sender: { select: userPublicSelect },
        channel: {
          select: {
            id: true,
            name: true,
            spaceId: true,
            space: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    res.json({ notices });
  } catch (err) {
    console.error("Notices feed error:", err);
    res.status(500).json({ error: "Failed to fetch campus notices" });
  }
});

export default router;
