import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4005),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine(
      (v) => v.startsWith("postgresql://") || v.startsWith("postgres://"),
      "DATABASE_URL must be a PostgreSQL connection string"
    ),
  NEXTAUTH_URL: z.string().url("NEXTAUTH_URL must be a valid URL"),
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
  STORAGE_PROVIDER: z.enum(["local", "cloudinary", "s3"]).default("local"),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(25).default(10),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  AWS_REGION: z.string().optional().default("us-east-1"),
  AWS_ACCESS_KEY_ID: z.string().optional().default(""),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(""),
  AWS_S3_BUCKET: z.string().optional().default(""),
  AWS_S3_ENDPOINT: z.string().optional().default(""),
  TURN_SERVERS_JSON: z.string().optional().default(""),
});

function loadValidatedServerConfig() {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`)
      .join("\n");
    throw new Error(`[UniConnect API] Invalid environment configuration:\n${details}`);
  }
  const env = parsed.data;
  if (
    env.NODE_ENV === "production" &&
    env.NEXTAUTH_SECRET.toLowerCase().includes("replace-with")
  ) {
    throw new Error("[UniConnect API] NEXTAUTH_SECRET cannot use a placeholder in production.");
  }

  return {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    jwtSecret: env.NEXTAUTH_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    appUrl: env.NEXTAUTH_URL.replace(/\/+$/, ""),
    adminEmails: env.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
    storageProvider: env.STORAGE_PROVIDER,
    maxUploadSizeMb: env.MAX_UPLOAD_SIZE_MB,
    uploadDir: path.resolve(process.cwd(), "uploads"),
    turnServersJson: env.TURN_SERVERS_JSON,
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
