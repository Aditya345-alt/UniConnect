"use client";

import React from "react";
import { Phone, Video, GraduationCap, BookOpen, Calendar, Hash } from "lucide-react";
import { User } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { STATUS_META } from "@/lib/utils";

interface DMProfileSidebarProps {
  peer: User;
  onVoiceCall: (user: User) => void;
  onVideoCall: (user: User) => void;
  onViewFullProfile: (user: User) => void;
}

export function DMProfileSidebar({
  peer,
  onVoiceCall,
  onVideoCall,
  onViewFullProfile,
}: DMProfileSidebarProps) {
  const joinedLabel = peer.createdAt
    ? new Date(peer.createdAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Campus Verified";

  return (
    <aside className="w-72 xl:w-[300px] shrink-0 bg-[#121214] border-l border-white/[0.06] flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto">
        {/* Vibrant Royal Blue Banner matching Discord Onyx profile panel */}
        <div className="h-28 bg-gradient-to-br from-[#1b27f5] via-[#131be0] to-[#0f16b8] relative">
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onVoiceCall(peer)}
              title="Voice Call"
              className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition"
            >
              <Phone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onVideoCall(peer)}
              title="Video Call"
              className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition"
            >
              <Video className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="absolute -bottom-10 left-4 p-1.5 rounded-full bg-[#121214]">
            <Avatar
              name={peer.name}
              avatarUrl={peer.avatarUrl}
              status={peer.status}
              size="xl"
              showStatus
            />
          </div>
        </div>

        {/* User Details */}
        <div className="pt-12 px-4 pb-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#f2f3f5] leading-tight">
                {peer.name}
              </h2>
              <RoleBadge role={peer.role} compact />
            </div>
            <p className="text-xs text-[#b5bac1] mt-0.5 flex items-center gap-1.5">
              <span>{peer.rollNumber || peer.name.toLowerCase().replace(/\s+/g, "")}</span>
              <span>•</span>
              <span className="text-[#7c7f87]">{STATUS_META[peer.status]?.label || "Offline"}</span>
            </p>
          </div>

          {/* Info Card */}
          <div className="rounded-xl bg-[#1c1d20] border border-white/[0.06] p-3.5 space-y-3">
            {peer.bio && (
              <div className="pb-2.5 border-b border-white/[0.06]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7c7f87] mb-1">
                  About Me
                </p>
                <p className="text-xs text-[#dbdee1] leading-relaxed">{peer.bio}</p>
              </div>
            )}

            <div className="space-y-2 text-xs">
              {peer.department && (
                <div>
                  <p className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#5865f2]" /> Department
                  </p>
                  <p className="text-[#b5bac1] pl-5">{peer.department}</p>
                </div>
              )}

              {peer.semester && (
                <div>
                  <p className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#5865f2]" /> Semester
                  </p>
                  <p className="text-[#b5bac1] pl-5">Semester {peer.semester}</p>
                </div>
              )}

              {peer.rollNumber && (
                <div>
                  <p className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5 flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-[#5865f2]" /> Roll Number
                  </p>
                  <p className="text-[#b5bac1] pl-5 font-mono">{peer.rollNumber}</p>
                </div>
              )}

              <div>
                <p className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#5865f2]" /> Member Since
                </p>
                <p className="text-[#b5bac1] pl-5">{joinedLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom View Full Profile Button */}
      <div className="p-3 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={() => onViewFullProfile(peer)}
          className="w-full py-2.5 px-3 rounded-lg bg-[#222327] hover:bg-[#2a2b30] border border-white/[0.08] text-xs font-semibold text-[#f2f3f5] transition"
        >
          View Full Profile
        </button>
      </div>
    </aside>
  );
}
