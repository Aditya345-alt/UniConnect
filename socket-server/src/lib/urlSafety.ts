import { z } from "zod";

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (url.startsWith("/uploads/")) return !url.includes("..");
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const safeMediaUrlSchema = z
  .string()
  .max(1000)
  .refine((u) => isSafeMediaUrl(u), "Media URL must be a local /uploads/ path or HTTPS URL")
  .nullable()
  .optional();
