"use client";

import React from "react";
import { Compass, MessageCircle, Bell, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type MobileNavTab = "spaces" | "dms" | "notices" | "profile";

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  unreadNotices: number;
  onSelectTab: (tab: MobileNavTab) => void;
}

export function MobileBottomNav({
  activeTab,
  unreadNotices,
  onSelectTab,
}: MobileBottomNavProps) {
  const items: Array<{
    id: MobileNavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "spaces", label: "Spaces", icon: Compass },
    { id: "dms", label: "DMs", icon: MessageCircle },
    { id: "notices", label: "Notices", icon: Bell, badge: unreadNotices },
    { id: "profile", label: "Profile", icon: UserIcon },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden shrink-0 bg-[#121214] border-t border-white/[0.08] px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 z-30"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={cn(
              "relative flex flex-col items-center justify-center py-1 rounded-xl transition",
              active ? "text-[#f2f3f5]" : "text-[#949ba4]"
            )}
          >
            <div className="relative">
              <Icon className={cn("w-5 h-5", active && "text-[#5865f2]")} />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#f23f43] text-white text-[9px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
