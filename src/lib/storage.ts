import crypto from "crypto";
import path from "path";
import { put } from "@vercel/blob";
import { getServerEnv } from "./env";

export const ALLOWED_MIME_TO_EXT: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
};

export const ALLOWED_MIME_TYPES = new Set(Object.keys(ALLOWED_MIME_TO_EXT));

export function verifyMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 4) return false;
  if (mime === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mime === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export function buildSafeObjectKey(originalName: string, mimeType: string): string {
  const rawExt = path.posix.extname(originalName).toLowerCase();
  const allowedExts = ALLOWED_MIME_TO_EXT[mimeType] || [];
  const safeExt = allowedExts.includes(rawExt) ? rawExt : allowedExts[0] || ".bin";
  return `${crypto.randomUUID()}${safeExt}`;
}

export function sanitizeDisplayName(originalName: string): string {
  return (
    path.posix.basename(originalName).replace(/[\r\n<>:"/\\|?*]/g, "_").slice(0, 120) ||
    "attachment"
  );
}

export interface UploadedFileResult {
  url: string;
  name: string;
  type: string;
  size: number;
}

export function hasCloudStorageConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.BLOB_READ_WRITE_TOKEN ||
      (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) ||
      (env.AWS_S3_BUCKET && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY)
  );
}

export async function uploadToCloudStorage(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<UploadedFileResult> {
  const env = getServerEnv();
  const { buffer, originalName, mimeType } = params;

  const allowedExts = ALLOWED_MIME_TO_EXT[mimeType];
  const ext = path.posix.extname(originalName).toLowerCase();
  if (!allowedExts || !allowedExts.includes(ext)) {
    throw new Error(
      `Unsupported or disallowed file type (${mimeType}). Allowed: PDF, PNG, JPEG, WebP.`
    );
  }

  if (!verifyMagicBytes(buffer, mimeType)) {
    throw new Error("File signature does not match an allowed PDF or image format.");
  }

  const displayName = sanitizeDisplayName(originalName);
  const objectKey = buildSafeObjectKey(originalName, mimeType);

  if (
    (env.STORAGE_PROVIDER === "vercel-blob" ||
      (env.STORAGE_PROVIDER === "local" && Boolean(env.BLOB_READ_WRITE_TOKEN))) &&
    env.BLOB_READ_WRITE_TOKEN
  ) {
    const blob = await put(`uniconnect/${objectKey}`, buffer, {
      access: "public",
      contentType: mimeType,
      token: env.BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: false,
    });
    return { url: blob.url, name: displayName, type: mimeType, size: buffer.length };
  }

  if (
    (env.STORAGE_PROVIDER === "cloudinary" || env.STORAGE_PROVIDER === "local") &&
    env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET
  ) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "uniconnect";
    const signStr = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(signStr).digest("hex");

    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(buffer)], { type: mimeType }), objectKey);
    formData.append("api_key", env.CLOUDINARY_API_KEY);
    formData.append("timestamp", timestamp);
    formData.append("folder", folder);
    formData.append("signature", signature);

    const resourceType = mimeType.startsWith("image/") ? "image" : "raw";
    const endpoint = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    const response = await fetch(endpoint, { method: "POST", body: formData });
    if (!response.ok) {
      throw new Error(`Cloudinary upload failed: ${await response.text()}`);
    }
    const data = (await response.json()) as { secure_url: string };
    return { url: data.secure_url, name: displayName, type: mimeType, size: buffer.length };
  }

  if (
    (env.STORAGE_PROVIDER === "s3" || env.STORAGE_PROVIDER === "local") &&
    env.AWS_S3_BUCKET &&
    env.AWS_ACCESS_KEY_ID &&
    env.AWS_SECRET_ACCESS_KEY
  ) {
    const key = `uniconnect/${objectKey}`;
    const region = env.AWS_REGION || "us-east-1";
    const baseEndpoint = env.AWS_S3_ENDPOINT
      ? env.AWS_S3_ENDPOINT.replace(/\/+$/, "")
      : `https://${env.AWS_S3_BUCKET}.s3.${region}.amazonaws.com`;
    const targetUrl = env.AWS_S3_ENDPOINT
      ? `${baseEndpoint}/${env.AWS_S3_BUCKET}/${key}`
      : `${baseEndpoint}/${key}`;

    const parsedUrl = new URL(targetUrl);
    const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = crypto.createHash("sha256").update(buffer).digest("hex");
    const canonicalHeaders =
      `content-type:${mimeType}\n` +
      `host:${parsedUrl.host}\n` +
      `x-amz-content-sha256:${payloadHash}\n` +
      `x-amz-date:${amzDate}\n`;
    const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
    const canonicalRequest = [
      "PUT",
      parsedUrl.pathname,
      "",
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");
    const scope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      scope,
      crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
    ].join("\n");
    const hmac = (k: Buffer | string, d: string) => crypto.createHmac("sha256", k).update(d).digest();
    const kSigning = hmac(hmac(hmac(hmac(`AWS4${env.AWS_SECRET_ACCESS_KEY}`, dateStamp), region), "s3"), "aws4_request");
    const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

    const response = await fetch(targetUrl, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
        "x-amz-content-sha256": payloadHash,
        "x-amz-date": amzDate,
        Authorization: `AWS4-HMAC-SHA256 Credential=${env.AWS_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
      body: new Uint8Array(buffer),
    });
    if (!response.ok) {
      throw new Error(`S3 upload failed (${response.status}): ${await response.text()}`);
    }
    return { url: targetUrl, name: displayName, type: mimeType, size: buffer.length };
  }

  throw new Error(
    "Cloud storage is not configured. Set BLOB_READ_WRITE_TOKEN (Vercel Blob), Cloudinary, or AWS S3 keys."
  );
}
