import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { UserRole, UserStatus } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDateDivider(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || "")
    .join("");
}

export const ROLE_META: Record<
  UserRole,
  { label: string; shortLabel: string; badgeClass: string; textClass: string }
> = {
  ADMIN: {
    label: "Admin",
    shortLabel: "ADMIN",
    badgeClass: "bg-rose-500/20 text-rose-300 border border-rose-500/40",
    textClass: "text-rose-400",
  },
  FACULTY: {
    label: "Faculty",
    shortLabel: "FACULTY",
    badgeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
    textClass: "text-amber-300",
  },
  CR: {
    label: "Class Rep",
    shortLabel: "CR",
    badgeClass: "bg-[#5865f2]/25 text-indigo-300 border border-[#5865f2]/50",
    textClass: "text-indigo-300",
  },
  STUDENT: {
    label: "Student",
    shortLabel: "STUDENT",
    badgeClass: "bg-zinc-600/30 text-zinc-300 border border-zinc-500/30",
    textClass: "text-[#f2f3f5]",
  },
};

export const STATUS_META: Record<UserStatus, { label: string; colorClass: string }> = {
  ONLINE: { label: "Online", colorClass: "bg-[#23a55a]" },
  IDLE: { label: "Idle", colorClass: "bg-[#f0b232]" },
  DND: { label: "Do Not Disturb", colorClass: "bg-[#f23f43]" },
  OFFLINE: { label: "Offline", colorClass: "bg-[#80848e]" },
};

