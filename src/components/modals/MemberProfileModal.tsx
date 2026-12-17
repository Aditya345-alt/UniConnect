"use client";

import React from "react";
import { MessageSquare, Phone, Video, BookOpen, Hash, GraduationCap } from "lucide-react";
import { User } from "@/types";
import { ResponsiveModal } from "./ResponsiveModal";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { STATUS_META } from "@/lib/utils";

interface MemberProfileModalProps {
  member: User | null;
  currentUserId?: string;
  onClose: () => void;
  onMessage: (user: User) => void;
  onVoiceCall: (user: User) => void;
  onVideoCall: (user: User) => void;
}

export function MemberProfileModal({
  member,
  currentUserId,
  onClose,
  onMessage,
  onVoiceCall,
  onVideoCall,
}: MemberProfileModalProps) {
  const isSelf = member?.id === currentUserId;

  return (
    <ResponsiveModal open={Boolean(member)} onClose={onClose} maxWidthClass="max-w-sm">
      {member && (
        <div className="-mx-5 -mt-4">
          {/* Profile Banner */}
          <div className="h-24 bg-gradient-to-br from-[#1b27f5] via-[#131be0] to-[#0f16b8] relative">
            <div className="absolute -bottom-10 left-5 p-1 rounded-full bg-[#121214]">
              <Avatar
                name={member.name}
                avatarUrl={member.avatarUrl}
                status={member.status}
                size="xl"
                showStatus
              />
            </div>
          </div>

          <div className="pt-12 px-5 pb-4 space-y-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-[#f2f3f5]">{member.name}</h3>
                <RoleBadge role={member.role} />
              </div>
              <p className="text-xs text-[#949ba4] mt-0.5">
                {member.rollNumber ? `${member.rollNumber} • ` : ""}
                {STATUS_META[member.status]?.label || "Offline"}
              </p>
            </div>

            <div className="bg-[#1c1d20] rounded-xl p-3.5 space-y-2.5 border border-white/[0.06]">
              <div className="flex items-center gap-2 text-xs text-[#b5bac1]">
                <GraduationCap className="w-4 h-4 text-[#5865f2] shrink-0" />
                <span>
                  <strong className="text-[#f2f3f5]">Department:</strong> {member.department}
                </span>
              </div>
              {member.semester && (
                <div className="flex items-center gap-2 text-xs text-[#b5bac1]">
                  <BookOpen className="w-4 h-4 text-[#5865f2] shrink-0" />
                  <span>
                    <strong className="text-[#f2f3f5]">Semester:</strong> Semester {member.semester}
                  </span>
                </div>
              )}
              {member.rollNumber && (
                <div className="flex items-center gap-2 text-xs text-[#b5bac1]">
                  <Hash className="w-4 h-4 text-[#5865f2] shrink-0" />
                  <span>
                    <strong className="text-[#f2f3f5]">ID / Roll No:</strong> {member.rollNumber}
                  </span>
                </div>
              )}

              {member.bio && (
                <div className="pt-2 border-t border-white/5">
                  <p className="text-[11px] uppercase font-semibold text-[#949ba4] mb-1">
                    About Me
                  </p>
                  <p className="text-xs text-[#dbdee1] leading-relaxed">{member.bio}</p>
                </div>
              )}
            </div>

            {!isSelf && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() => {
                    onMessage(member);
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-medium transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Message
                </button>
                <button
                  onClick={() => {
                    onVoiceCall(member);
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#23a55a]/20 hover:bg-[#23a55a]/30 text-[#23a55a] border border-[#23a55a]/30 text-xs font-medium transition"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Voice
                </button>
                <button
                  onClick={() => {
                    onVideoCall(member);
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5] text-xs font-medium transition"
                >
                  <Video className="w-3.5 h-3.5" />
                  Video
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
}

