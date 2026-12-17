import { Router, Response } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { userPublicSelect, messageInclude, serializeMessage } from "../lib/serializers";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string | undefined)?.trim();
    if (!q || q.length < 1) {
      res.json({ users: [], messages: [], files: [] });
      return;
    }

    const memberships = await prisma.spaceMember.findMany({
      where: { userId: req.user!.id },
      select: { spaceId: true },
    });
    const spaceIds = memberships.map((m) => m.spaceId);

    const [users, messages, files] = await Promise.all([
      prisma.user.findMany({
        where: {
          onboardingComplete: true,
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { rollNumber: { contains: q, mode: "insensitive" } },
            { department: { contains: q, mode: "insensitive" } },
          ],
        },
        select: userPublicSelect,
        take: 15,
      }),
      prisma.message.findMany({
        where: {
          channel: { spaceId: { in: spaceIds } },
          content: { contains: q, mode: "insensitive" },
        },
        include: {
          ...messageInclude,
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
        take: 20,
      }),
      prisma.message.findMany({
        where: {
          channel: { spaceId: { in: spaceIds } },
          attachmentUrl: { not: null },
          attachmentName: { contains: q, mode: "insensitive" },
        },
        include: {
          ...messageInclude,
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
        take: 20,
      }),
    ]);

    res.json({
      users,
      messages: messages.map((m) => ({
        ...serializeMessage(m),
        channel: m.channel,
      })),
      files: files.map((f) => ({
        ...serializeMessage(f),
        channel: f.channel,
      })),
    });
  } catch (err) {
    console.error("Global search error:", err);
    res.status(500).json({ error: "Search failed" });
  }
});

export default router;
