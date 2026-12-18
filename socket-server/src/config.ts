import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const isProd = process.env.NODE_ENV === "production";

function parseOriginList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4005),
    DATABASE_URL: z
      .string()
      .min(1, "DATABASE_URL is required")
      .refine(
        (v) => v.startsWith("postgresql://") || v.startsWith("postgres://"),
        "DATABASE_URL must be a PostgreSQL connection string"
      ),
    FRONTEND_URL: z.string().optional().default(""),
    NEXTAUTH_URL: z.string().optional().default(""),
    NEXTAUTH_SECRET: z
      .string()
      .min(
        isProd ? 32 : 16,
        isProd
          ? "NEXTAUTH_SECRET must be at least 32 characters in production"
          : "NEXTAUTH_SECRET must be at least 16 characters"
      ),
    JWT_SECRET: z.string().optional(),
    JWT_EXPIRES_IN: z.string().default("7d"),
    ADMIN_EMAILS: z.string().optional().default(""),
    STORAGE_PROVIDER: z
      .enum(["local", "vercel-blob", "cloudinary", "s3"])
      .default("local"),
    MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(25).default(10),
    BLOB_READ_WRITE_TOKEN: z.string().optional().default(""),
    CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
    CLOUDINARY_API_KEY: z.string().optional().default(""),
    CLOUDINARY_API_SECRET: z.string().optional().default(""),
    AWS_REGION: z.string().optional().default("us-east-1"),
    AWS_ACCESS_KEY_ID: z.string().optional().default(""),
    AWS_SECRET_ACCESS_KEY: z.string().optional().default(""),
    AWS_S3_BUCKET: z.string().optional().default(""),
    AWS_S3_ENDPOINT: z.string().optional().default(""),
    TURN_SERVERS_JSON: z.string().optional().default(""),
  })
  .superRefine((val, ctx) => {
    const rawOrigins = parseOriginList(val.FRONTEND_URL || val.NEXTAUTH_URL);
    if (rawOrigins.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["FRONTEND_URL"],
        message: "FRONTEND_URL (or NEXTAUTH_URL) must specify at least one valid origin URL",
      });
      return;
    }
    for (const origin of rawOrigins) {
      try {
        new URL(origin);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["FRONTEND_URL"],
          message: `Invalid URL in FRONTEND_URL / NEXTAUTH_URL: ${origin}`,
        });
      }
    }
  });

function loadValidatedServerConfig() {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`)
      .join("\n");
    throw new Error(`[UniConnect Socket Server] Invalid environment configuration:\n${details}`);
  }
  const env = parsed.data;
  if (
    env.NODE_ENV === "production" &&
    env.NEXTAUTH_SECRET.toLowerCase().includes("replace-with")
  ) {
    throw new Error(
      "[UniConnect Socket Server] NEXTAUTH_SECRET cannot use a placeholder in production."
    );
  }

  const frontendUrls = Array.from(
    new Set([
      ...parseOriginList(env.FRONTEND_URL),
      ...parseOriginList(env.NEXTAUTH_URL),
    ])
  ).map((u) => new URL(u).origin);

  return {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    jwtSecret: env.NEXTAUTH_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    appUrl: frontendUrls[0],
    frontendUrls,
    adminEmails: env.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
    storageProvider: env.STORAGE_PROVIDER,
    maxUploadSizeMb: env.MAX_UPLOAD_SIZE_MB,
    uploadDir: path.resolve(process.cwd(), "uploads"),
    turnServersJson: env.TURN_SERVERS_JSON,
    blobToken: env.BLOB_READ_WRITE_TOKEN,
    cloudinary: {
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      apiSecret: env.CLOUDINARY_API_SECRET,
    },
    s3: {
      region: env.AWS_REGION,
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      bucket: env.AWS_S3_BUCKET,
      endpoint: env.AWS_S3_ENDPOINT,
    },
  };
}

export const config = loadValidatedServerConfig();
