"use client";

import React from "react";
import { Plus, Search, ShieldCheck } from "lucide-react";
import { Space, UserRole } from "@/types";
import { cn, getInitials } from "@/lib/utils";

interface CampusSpaceRailProps {
  spaces: Space[];
  activeView: "home" | "space" | "notices";
  activeSpaceId: string | null;
  unreadNoticeCount: number;
  userRole: UserRole;
  onSelectHome: () => void;
  onSelectSpace: (space: Space) => void;
  onOpenCreateSpace: () => void;
  onOpenSearch: () => void;
  onOpenAdminPanel: () => void;
}

export function CampusSpaceRail({
  spaces,
  activeView,
  activeSpaceId,
  unreadNoticeCount,
  userRole,
  onSelectHome,
  onSelectSpace,
  onOpenCreateSpace,
  onOpenSearch,
  onOpenAdminPanel,
}: CampusSpaceRailProps) {
  return (
    <nav
      aria-label="Campus Spaces"
      className="w-[70px] shrink-0 bg-[#121214] flex flex-col items-center py-3 gap-2 overflow-y-auto border-r border-white/[0.06]"
    >
      {/* Home / Direct Messages */}
      <div className="relative group flex items-center justify-center w-full">
        <span
          className={cn(
            "absolute left-0 w-1 rounded-r-full bg-white transition-all",
            activeView === "home" ? "h-9" : "h-0 group-hover:h-5"
          )}
        />
        <button
          type="button"
          onClick={onSelectHome}
          title="Home & Direct Messages"
          className={cn(
            "w-12 h-12 flex items-center justify-center transition-all p-1 overflow-hidden",
            activeView === "home"
              ? "rounded-2xl bg-[#5865f2] shadow-[0_0_16px_rgba(88,101,242,0.45)]"
              : "rounded-full hover:rounded-2xl bg-[#1c1d20] hover:bg-[#5865f2]/25 border border-white/[0.06]"
          )}
        >
          <img
            src="/logo.png"
            alt="UniConnect Home & DMs"
            className="w-full h-full object-contain scale-105"
          />
        </button>
      </div>

      {/* Global Search */}
      <button
        type="button"
        onClick={onOpenSearch}
        title="Search Users, Messages & Files"
        className="w-12 h-12 rounded-full hover:rounded-2xl bg-[#1c1d20] hover:bg-[#5865f2] text-[#b5bac1] hover:text-white border border-white/[0.06] flex items-center justify-center transition-all"
      >
        <Search className="w-5 h-5" />
      </button>

      <div className="w-8 h-[1px] bg-white/[0.08] my-0.5" />

      {/* Spaces List */}
      {spaces.map((space, index) => {
        const isSelected = activeView === "space" && activeSpaceId === space.id;
        const spaceUnread = space.channels.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

        return (
          <div
            key={space.id}
            className="relative group flex items-center justify-center w-full"
          >
            <span
              className={cn(
                "absolute left-0 w-1 rounded-r-full bg-white transition-all",
                isSelected ? "h-9" : spaceUnread > 0 ? "h-2" : "h-0 group-hover:h-5"
              )}
            />
            <button
              type="button"
              onClick={() => onSelectSpace(space)}
              title={space.name}
              className={cn(
                "w-12 h-12 flex items-center justify-center font-bold text-sm transition-all relative border border-white/[0.06]",
                isSelected
                  ? "rounded-2xl bg-[#5865f2] text-white border-[#5865f2]"
                  : "rounded-full hover:rounded-2xl bg-[#1c1d20] hover:bg-[#26272c] text-[#f2f3f5]"
              )}
            >
              {space.iconUrl ? (
                <img
                  src={space.iconUrl}
                  alt={space.name}
                  className="w-full h-full object-cover rounded-[inherit]"
                />
              ) : (
                getInitials(space.name)
              )}

              {(spaceUnread > 0 || (index === 0 && unreadNoticeCount > 0)) && (
                <span className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f23f43] text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#121214]">
                  {spaceUnread > 0 ? spaceUnread : unreadNoticeCount}
                </span>
              )}
            </button>
          </div>
        );
      })}

      {/* Add / Join Space */}
      <button
        type="button"
        onClick={onOpenCreateSpace}
        title="Create or Join Space"
        className="w-12 h-12 rounded-full hover:rounded-2xl bg-[#1c1d20] hover:bg-[#23a55a] text-[#b5bac1] hover:text-white border border-white/[0.06] flex items-center justify-center transition-all mt-1"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Admin Panel Button */}
      {userRole === "ADMIN" && (
        <button
          type="button"
          onClick={onOpenAdminPanel}
          title="Admin Panel (Manage Roles)"
          className="w-12 h-12 rounded-full hover:rounded-2xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/25 flex items-center justify-center transition-all mt-auto"
        >
          <ShieldCheck className="w-5 h-5" />
        </button>
      )}
    </nav>
  );
}
