import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error("src/lib/env.ts is server-only and must never be imported in client code.");
}

const isProd = process.env.NODE_ENV === "production";

export function resolveEffectiveNextAuthUrl(): string {
  const explicit = process.env.NEXTAUTH_URL?.trim();
  if (explicit) return explicit;
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
  }
  return "";
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z
      .string()
      .min(1, "DATABASE_URL is required")
      .refine(
        (v) => v.startsWith("postgresql://") || v.startsWith("postgres://"),
        "DATABASE_URL must be a PostgreSQL connection string"
      ),
    NEXTAUTH_URL: z.string().url("NEXTAUTH_URL must be a valid URL"),
    AUTH_TRUST_HOST: z.string().optional().default("true"),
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
    GOOGLE_CLIENT_ID: z.string().trim().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(""),
    ADMIN_EMAILS: z.string().optional().default(""),
    BACKEND_INTERNAL_URL: z.string().optional().default(""),
    STORAGE_PROVIDER: z
      .enum(["local", "vercel-blob", "cloudinary", "s3"])
      .default("local"),
    MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(25).default(10),
    BLOB_READ_WRITE_TOKEN: z.string().trim().optional().default(""),
    CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(""),
    CLOUDINARY_API_KEY: z.string().trim().optional().default(""),
    CLOUDINARY_API_SECRET: z.string().trim().optional().default(""),
    AWS_REGION: z.string().trim().optional().default("us-east-1"),
    AWS_ACCESS_KEY_ID: z.string().trim().optional().default(""),
    AWS_SECRET_ACCESS_KEY: z.string().trim().optional().default(""),
    AWS_S3_BUCKET: z.string().trim().optional().default(""),
    AWS_S3_ENDPOINT: z.string().trim().optional().default(""),
    TURN_SERVERS_JSON: z.string().optional().default(""),
  })
  .superRefine((val, ctx) => {
    const hasId = Boolean(val.GOOGLE_CLIENT_ID?.trim());
    const hasSecret = Boolean(val.GOOGLE_CLIENT_SECRET?.trim());
    if (hasId !== hasSecret) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be provided together.",
      });
    }
    if (
      val.NODE_ENV === "production" &&
      val.NEXTAUTH_SECRET.toLowerCase().includes("replace-with")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "NEXTAUTH_SECRET cannot use a placeholder value in production.",
      });
    }
  });

let cachedEnv: z.infer<typeof envSchema> | null = null;

export function getServerEnv() {
  if (cachedEnv) return cachedEnv;
  const candidate = {
    ...process.env,
    NEXTAUTH_URL: resolveEffectiveNextAuthUrl(),
  };
  const parsed = envSchema.safeParse(candidate);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "env"}: ${i.message}`)
      .join("\n");
    throw new Error(`[UniConnect] Invalid environment configuration:\n${formatted}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function getGoogleCallbackUrl(): string {
  const base = resolveEffectiveNextAuthUrl() || "http://localhost:3005";
  return `${base.replace(/\/+$/, "")}/api/auth/callback/google`;
}

export function getAdminEmailSet(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}
