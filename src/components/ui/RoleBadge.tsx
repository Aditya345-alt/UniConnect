"use client";

import React from "react";
import { ShieldCheck, GraduationCap, Megaphone } from "lucide-react";
import { UserRole } from "@/types";
import { cn, ROLE_META } from "@/lib/utils";

export function RoleBadge({
  role,
  compact = false,
}: {
  role: UserRole;
  compact?: boolean;
}) {
  if (role === "STUDENT" && compact) return null;
  const meta = ROLE_META[role];

  const Icon =
    role === "ADMIN"
      ? ShieldCheck
      : role === "FACULTY"
      ? GraduationCap
      : role === "CR"
      ? Megaphone
      : null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide leading-none",
        meta.badgeClass
      )}
    >
      {Icon && <Icon className="w-2.5 h-2.5" />}
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

