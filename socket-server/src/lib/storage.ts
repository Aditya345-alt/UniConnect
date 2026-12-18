import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { put } from "@vercel/blob";
import { config } from "../config";

// Strict safe allowlist (blocks HTML, SVG, JS, executables to prevent Stored XSS)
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

export function buildSafeObjectKey(originalName: string, mimeType?: string): string {
  const rawExt = path.extname(originalName).toLowerCase();
  const allowedExts = mimeType ? ALLOWED_MIME_TO_EXT[mimeType] : undefined;
  let safeExt = ".bin";
  if (allowedExts) {
    safeExt = allowedExts.includes(rawExt) ? rawExt : allowedExts[0];
  } else if (/^\.(pdf|png|jpg|jpeg|webp)$/.test(rawExt)) {
    safeExt = rawExt;
  }
  return `${crypto.randomUUID()}${safeExt}`;
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadSizeMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ALLOWED_MIME_TO_EXT[file.mimetype];
    if (!allowedExts || !allowedExts.includes(ext)) {
      cb(
        new Error(
          `Unsupported or disallowed file type (${file.mimetype}). Allowed: PDF, PNG, JPEG, WebP.`
        )
      );
      return;
    }
    cb(null, true);
  },
});

export interface UploadedFileResult {
  url: string;
  name: string;
  type: string;
  size: number;
}

function hasCloudinaryConfig(): boolean {
  return Boolean(
    config.cloudinary.cloudName &&
      config.cloudinary.apiKey &&
      config.cloudinary.apiSecret
  );
}

function hasS3Config(): boolean {
  return Boolean(
    config.s3.bucket && config.s3.accessKeyId && config.s3.secretAccessKey
  );
}

function isEphemeralHostOrProd(): boolean {
  return Boolean(
    config.nodeEnv === "production" ||
      process.env.VERCEL ||
      process.env.RENDER ||
      process.env.RAILWAY_ENVIRONMENT
  );
}

export async function saveUploadedFile(file: Express.Multer.File): Promise<UploadedFileResult> {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !verifyMagicBytes(file.buffer, file.mimetype)) {
    throw new Error("File signature does not match an allowed PDF or image format.");
  }

  const sanitizedDisplayName =
    path.basename(file.originalname).replace(/[\r\n<>:"/\\|?*]/g, "_").slice(0, 120) ||
    "attachment";

  if (
    (config.storageProvider === "vercel-blob" ||
      (config.storageProvider === "local" && Boolean(config.blobToken))) &&
    config.blobToken
  ) {
    return uploadToVercelBlob(file, sanitizedDisplayName);
  }

  if (
    (config.storageProvider === "cloudinary" || config.storageProvider === "local") &&
    hasCloudinaryConfig()
  ) {
    return uploadToCloudinary(file, sanitizedDisplayName);
  }

  if (
    (config.storageProvider === "s3" || config.storageProvider === "local") &&
    hasS3Config()
  ) {
    return uploadToS3(file, sanitizedDisplayName);
  }

  if (isEphemeralHostOrProd()) {
    throw new Error(
      "Cloud storage is required in production. Configure BLOB_READ_WRITE_TOKEN (Vercel Blob), Cloudinary, or AWS S3 keys."
    );
  }

  await fs.promises.mkdir(config.uploadDir, { recursive: true });
  const uniqueName = buildSafeObjectKey(file.originalname, file.mimetype);
  const destPath = path.join(config.uploadDir, uniqueName);
  await fs.promises.writeFile(destPath, file.buffer);

  return {
    url: `/uploads/${uniqueName}`,
    name: sanitizedDisplayName,
    type: file.mimetype,
    size: file.size,
  };
}

async function uploadToVercelBlob(
  file: Express.Multer.File,
  displayName: string
): Promise<UploadedFileResult> {
  const objectKey = `uniconnect/${buildSafeObjectKey(file.originalname, file.mimetype)}`;
  const blob = await put(objectKey, file.buffer, {
    access: "public",
    contentType: file.mimetype,
    token: config.blobToken,
    addRandomSuffix: false,
  });
  return {
    url: blob.url,
    name: displayName,
    type: file.mimetype,
    size: file.size,
  };
}

async function uploadToCloudinary(
  file: Express.Multer.File,
  displayName: string
): Promise<UploadedFileResult> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "uniconnect";
  const signStr = `folder=${folder}&timestamp=${timestamp}${config.cloudinary.apiSecret}`;
  const signature = crypto.createHash("sha1").update(signStr).digest("hex");

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
  formData.append("file", blob, buildSafeObjectKey(file.originalname, file.mimetype));
  formData.append("api_key", config.cloudinary.apiKey);
  formData.append("timestamp", timestamp);
  formData.append("folder", folder);
  formData.append("signature", signature);

  const resourceType = file.mimetype.startsWith("image/") ? "image" : "raw";
  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/${resourceType}/upload`;

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary upload failed: ${errText}`);
  }

  const data = (await response.json()) as { secure_url: string };
  return {
    url: data.secure_url,
    name: displayName,
    type: file.mimetype,
    size: file.size,
  };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

export function signS3PutHeaders(params: {
  host: string;
  canonicalUri: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  contentType: string;
  payloadHash: string;
  amzDate: string;
}): Record<string, string> {
  const dateStamp = params.amzDate.slice(0, 8);
  const canonicalHeaders =
    `content-type:${params.contentType}\n` +
    `host:${params.host}\n` +
    `x-amz-content-sha256:${params.payloadHash}\n` +
    `x-amz-date:${params.amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    params.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${params.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    params.amzDate,
    scope,
    crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  return {
    "Content-Type": params.contentType,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": params.amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

async function uploadToS3(
  file: Express.Multer.File,
  displayName: string
): Promise<UploadedFileResult> {
  const key = `uniconnect/${buildSafeObjectKey(file.originalname, file.mimetype)}`;
  const region = config.s3.region || "us-east-1";
  const baseEndpoint = config.s3.endpoint
    ? config.s3.endpoint.replace(/\/+$/, "")
    : `https://${config.s3.bucket}.s3.${region}.amazonaws.com`;

  const targetUrl = config.s3.endpoint
    ? `${baseEndpoint}/${config.s3.bucket}/${key}`
    : `${baseEndpoint}/${key}`;

  const parsedUrl = new URL(targetUrl);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const payloadHash = crypto.createHash("sha256").update(file.buffer).digest("hex");

  const headers = signS3PutHeaders({
    host: parsedUrl.host,
    canonicalUri: parsedUrl.pathname,
    region,
    accessKeyId: config.s3.accessKeyId,
    secretAccessKey: config.s3.secretAccessKey,
    contentType: file.mimetype,
    payloadHash,
    amzDate,
  });

  const response = await fetch(targetUrl, {
    method: "PUT",
    headers,
    body: new Uint8Array(file.buffer),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`S3 upload failed (${response.status}): ${errText}`);
  }

  return {
    url: targetUrl,
    name: displayName,
    type: file.mimetype,
    size: file.size,
  };
}
