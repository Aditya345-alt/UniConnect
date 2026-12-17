import { Router, Response } from "express";
import { z } from "zod";
import { UserStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { userPrivateSelect, userPublicSelect } from "../lib/serializers";
import { safeMediaUrlSchema } from "../lib/urlSafety";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

router.get("/me", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const me = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: userPrivateSelect,
  });
  res.json({ user: me });
});

router.get("/", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string | undefined)?.trim();
    const users = await prisma.user.findMany({
      where: {
        onboardingComplete: true,
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { rollNumber: { contains: q, mode: "insensitive" } },
                { department: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: userPublicSelect,
      orderBy: [{ role: "desc" }, { name: "asc" }],
      take: 100,
    });
    res.json({ users });
  } catch (err) {
    console.error("List users error:", err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.get("/:id", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = paramStr(req.params.id);
    const isSelf = id === req.user!.id;
    const user = await prisma.user.findUnique({
      where: { id },
      select: isSelf ? userPrivateSelect : userPublicSelect,
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

const onboardingSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    rollNumber: z.string().trim().min(2).max(32),
    department: z.string().trim().min(2).max(80),
    semester: z.number().int().min(1).max(10),
    bio: z.string().trim().max(280).optional(),
    avatarUrl: safeMediaUrlSchema,
  })
  .strict();

router.patch("/me/onboarding", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const parsed = onboardingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please complete all required onboarding fields", details: parsed.error.flatten() });
      return;
    }

    const normalizedRoll = parsed.data.rollNumber.toUpperCase();
    const conflict = await prisma.user.findFirst({
      where: {
        rollNumber: normalizedRoll,
        id: { not: req.user!.id },
      },
    });
    if (conflict) {
      res.status(409).json({ error: "This College Roll Number is already registered to another student." });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        name: parsed.data.name,
        rollNumber: normalizedRoll,
        department: parsed.data.department,
        semester: parsed.data.semester,
        bio: parsed.data.bio || "",
        ...(parsed.data.avatarUrl !== undefined ? { avatarUrl: parsed.data.avatarUrl } : {}),
        onboardingComplete: true,
        status: UserStatus.ONLINE,
      },
      select: userPublicSelect,
    });

    try {
      getIO().emit("user:updated", { user: updated });
    } catch {
      // Ignore
    }

    res.json({ user: updated });
  } catch (err) {
    console.error("Onboarding error:", err);
    res.status(500).json({ error: "Failed to save onboarding details" });
  }
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    bio: z.string().trim().max(280).optional(),
    department: z.string().trim().min(2).max(80).optional(),
    semester: z.number().int().min(1).max(10).nullable().optional(),
    avatarUrl: safeMediaUrlSchema,
    status: z.enum(["ONLINE", "IDLE", "DND", "OFFLINE"]).optional(),
  })
  .strict();

router.patch("/me/profile", requireAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile update", details: parsed.error.flatten() });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        ...(parsed.data.department !== undefined ? { department: parsed.data.department } : {}),
        ...(parsed.data.semester !== undefined ? { semester: parsed.data.semester } : {}),
        ...(parsed.data.avatarUrl !== undefined ? { avatarUrl: parsed.data.avatarUrl } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status as UserStatus } : {}),
      },
      select: userPublicSelect,
    });

    try {
      const io = getIO();
      if (parsed.data.status) {
        io.emit("presence:update", { userId: updated.id, status: updated.status });
      }
      io.emit("user:updated", { user: updated });
    } catch {
      // Ignore
    }

    res.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

export default router;
