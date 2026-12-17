"use client";

import React from "react";
import { UserStatus } from "@/types";
import { cn, getInitials, STATUS_META } from "@/lib/utils";

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  status?: UserStatus;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showStatus?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-lg",
  xl: "w-20 h-20 text-2xl",
};

const DOT_SIZES = {
  xs: "w-2 h-2 border",
  sm: "w-2.5 h-2.5 border-2",
  md: "w-3 h-3 border-2",
  lg: "w-4 h-4 border-[3px]",
  xl: "w-5 h-5 border-[3px]",
};

const PALETTE = [
  "bg-[#5865f2]",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-cyan-600",
];

function pickColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function Avatar({
  name,
  avatarUrl,
  status,
  size = "md",
  showStatus = false,
  className,
}: AvatarProps) {
  return (
    <div className={cn("relative inline-flex shrink-0 select-none", className)}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={cn(
            "rounded-full object-cover bg-[#1e1f22]",
            SIZE_CLASSES[size]
          )}
        />
      ) : (
        <div
          className={cn(
            "rounded-full flex items-center justify-center font-semibold text-white",
            pickColor(name),
            SIZE_CLASSES[size]
          )}
        >
          {getInitials(name)}
        </div>
      )}

      {showStatus && status && (
        <span
          title={STATUS_META[status]?.label}
          className={cn(
            "absolute -bottom-0.5 -right-0.5 rounded-full border-[#121214]",
            DOT_SIZES[size],
            STATUS_META[status]?.colorClass || "bg-[#80848e]"
          )}
        />
      )}
    </div>
  );
}

