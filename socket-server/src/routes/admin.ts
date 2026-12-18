import { Router, Response } from "express";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { requireAuth, requireRole, AuthRequest } from "../middleware/auth";
import { adminLimiter } from "../middleware/rateLimit";
import { userPrivateSelect, userPublicSelect } from "../lib/serializers";
import { paramStr } from "../lib/params";
import { getIO } from "../socket";

const router = Router();

router.use(adminLimiter, requireAuth, requireRole(UserRole.ADMIN));

router.get("/users", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string | undefined)?.trim();
    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { rollNumber: { contains: q, mode: "insensitive" } },
              { department: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      select: userPrivateSelect,
      orderBy: [{ createdAt: "desc" }],
      take: 200,
    });
    res.json({ users });
  } catch (err) {
    console.error("Admin list users error:", err);
    res.status(500).json({ error: "Failed to list users" });
  }
});

const rolePatchSchema = z
  .object({
    role: z.enum(["STUDENT", "CR", "FACULTY", "ADMIN"]),
  })
  .strict();

router.patch("/users/:userId/role", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = paramStr(req.params.userId);
    const parsed = rolePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid role value" });
      return;
    }

    if (userId === req.user!.id && parsed.data.role !== UserRole.ADMIN) {
      res.status(400).json({ error: "Admins cannot demote their own active admin session." });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!existing) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const updatedPrivate = await prisma.user.update({
      where: { id: userId },
      data: { role: parsed.data.role as UserRole },
      select: userPrivateSelect,
    });

    const updatedPublic = await prisma.user.findUnique({
      where: { id: userId },
      select: userPublicSelect,
    });

    try {
      if (updatedPublic) {
        getIO().emit("user:updated", { user: updatedPublic });
      }
    } catch {
      // Ignore
    }

    res.json({ user: updatedPrivate });
  } catch (err) {
    console.error("Admin role update error:", err);
    res.status(500).json({ error: "Failed to update user role" });
  }
});

export default router;
