import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import jwt from "jsonwebtoken";
import { authOptions } from "@/lib/auth-options";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { checkMemoryRateLimit } from "@/lib/rate-limit";
import { hasCloudStorageConfigured, uploadToCloudStorage } from "@/lib/storage";

async function resolveAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) return session.user.id;

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const env = getServerEnv();
    const payload = jwt.verify(token, env.NEXTAUTH_SECRET) as { userId?: string };
    if (!payload.userId) return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true },
    });
    return user?.id || null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await resolveAuthenticatedUserId(req);
    if (!userId) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const rl = checkMemoryRateLimit(`upload:${userId}`, 20, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Upload rate limit reached. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const env = getServerEnv();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const maxBytes = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;
    if (file.size === 0 || file.size > maxBytes) {
      return NextResponse.json(
        { error: `File must be between 1 byte and ${env.MAX_UPLOAD_SIZE_MB} MB.` },
        { status: 400 }
      );
    }

    // In local non-Vercel development without cloud keys, forward to local socket-server
    if (!hasCloudStorageConfigured()) {
      if (env.NODE_ENV !== "production" && !process.env.VERCEL) {
        const backendUrl = (
          env.BACKEND_INTERNAL_URL ||
          process.env.NEXT_PUBLIC_SOCKET_URL ||
          "http://localhost:4005"
        ).replace(/\/+$/, "");

        const forwardBody = new FormData();
        forwardBody.append("file", file, file.name);
        const authHeader = req.headers.get("authorization");
        const upstream = await fetch(`${backendUrl}/api/uploads`, {
          method: "POST",
          headers: authHeader ? { Authorization: authHeader } : undefined,
          body: forwardBody,
        });
        const payload = await upstream.json().catch(() => ({ error: "Upload failed" }));
        return NextResponse.json(payload, { status: upstream.status });
      }

      return NextResponse.json(
        {
          error:
            "Cloud storage is not configured. Add BLOB_READ_WRITE_TOKEN (Vercel Blob), Cloudinary, or AWS S3 keys.",
        },
        { status: 503 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadToCloudStorage({
      buffer,
      originalName: file.name,
      mimeType: file.type,
    });

    return NextResponse.json({ file: result }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
