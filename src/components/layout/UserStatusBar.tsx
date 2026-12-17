"use client";

import React from "react";
import { Headphones, HeadphoneOff, Mic, MicOff, Settings } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCall } from "@/contexts/CallContext";
import { Avatar } from "@/components/ui/Avatar";
import { STATUS_META, cn } from "@/lib/utils";

interface UserStatusBarProps {
  onOpenSettings: () => void;
}

export function UserStatusBar({ onOpenSettings }: UserStatusBarProps) {
  const { user, updateMyProfile } = useAuth();
  const { activeCall, isMuted, isDeafened, toggleMute, toggleDeafen } = useCall();

  if (!user) return null;

  const cycleStatus = async () => {
    const order = ["ONLINE", "IDLE", "DND"] as const;
    const idx = order.indexOf(user.status as "ONLINE" | "IDLE" | "DND");
    const next = order[(idx + 1) % order.length];
    await updateMyProfile({ status: next });
  };

  return (
    <div className="p-2 shrink-0 bg-[#121214]">
      <div className="h-[52px] px-2.5 rounded-xl bg-[#1c1d20] border border-white/[0.07] flex items-center justify-between gap-2 shadow-lg">
        <button
          type="button"
          onClick={cycleStatus}
          title="Click to cycle status (Online / Idle / DND)"
          className="flex items-center gap-2 min-w-0 hover:bg-[#26272c] px-1.5 py-1 rounded-lg transition text-left flex-1"
        >
          <Avatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            status={user.status}
            size="sm"
            showStatus
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#f2f3f5] truncate">{user.name}</p>
            <p className="text-[10px] text-[#7c7f87] truncate">
              {STATUS_META[user.status]?.label || "Online"}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={activeCall ? toggleMute : undefined}
            title={activeCall ? (isMuted ? "Unmute" : "Mute") : "Join a voice channel to toggle mic"}
            className={cn(
              "p-1.5 rounded-lg transition",
              activeCall && isMuted
                ? "text-rose-400 bg-rose-500/10"
                : "text-[#b5bac1] hover:text-white hover:bg-[#26272c]",
              !activeCall && "opacity-65 cursor-default"
            )}
          >
            {activeCall && isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={activeCall ? toggleDeafen : undefined}
            title={activeCall ? (isDeafened ? "Undeafen" : "Deafen") : "Join a voice channel to deafen"}
            className={cn(
              "p-1.5 rounded-lg transition",
              activeCall && isDeafened
                ? "text-rose-400 bg-rose-500/10"
                : "text-[#b5bac1] hover:text-white hover:bg-[#26272c]",
              !activeCall && "opacity-65 cursor-default"
            )}
          >
            {activeCall && isDeafened ? (
              <HeadphoneOff className="w-4 h-4" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Profile & Settings"
            className="p-1.5 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#26272c] transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
