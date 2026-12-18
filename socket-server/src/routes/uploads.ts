import { Router, Response } from "express";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { uploadLimiter } from "../middleware/rateLimit";
import { uploadMiddleware, saveUploadedFile } from "../lib/storage";

const router = Router();

router.post(
  "/",
  uploadLimiter,
  requireAuth,
  uploadMiddleware.single("file"),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "No file uploaded" });
        return;
      }

      const result = await saveUploadedFile(req.file);
      res.status(201).json({ file: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      res.status(400).json({ error: message });
    }
  }
);

export default router;
