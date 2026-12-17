"use client";

import React from "react";
import { SpaceMemberUser, User } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { cn, ROLE_META } from "@/lib/utils";

interface MembersSidebarProps {
  members: SpaceMemberUser[];
  onSelectMember: (member: User) => void;
}

export function MembersSidebar({ members, onSelectMember }: MembersSidebarProps) {
  const facultyAndAdmins = members.filter(
    (m) => (m.role === "FACULTY" || m.role === "ADMIN") && m.status !== "OFFLINE"
  );
  const classReps = members.filter((m) => m.role === "CR" && m.status !== "OFFLINE");
  const onlineStudents = members.filter(
    (m) => m.role === "STUDENT" && m.status !== "OFFLINE"
  );
  const offline = members.filter((m) => m.status === "OFFLINE");

  const groups = [
    { title: "Faculty & Admin", list: facultyAndAdmins },
    { title: "Class Reps", list: classReps },
    { title: "Online Students", list: onlineStudents },
    { title: "Offline", list: offline },
  ].filter((g) => g.list.length > 0);

  return (
    <aside className="w-60 shrink-0 bg-[#121214] border-l border-white/[0.06] overflow-y-auto px-2.5 py-4 space-y-5">
      {groups.map((group) => (
        <div key={group.title} className="space-y-1">
          <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#7c7f87]">
            {group.title} — {group.list.length}
          </h3>
          {group.list.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMember(m)}
              className={cn(
                "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#1e1f23] transition text-left",
                m.status === "OFFLINE" && "opacity-55"
              )}
            >
              <Avatar
                name={m.name}
                avatarUrl={m.avatarUrl}
                status={m.status}
                size="sm"
                showStatus
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "text-xs font-medium truncate",
                      ROLE_META[m.role]?.textClass || "text-[#f2f3f5]"
                    )}
                  >
                    {m.name}
                  </span>
                  <RoleBadge role={m.role} compact />
                </div>
                <p className="text-[10px] text-[#7c7f87] truncate">
                  {m.semester ? `Sem ${m.semester} • ` : ""}
                  {m.department || "Campus Member"}
                </p>
              </div>
            </button>
          ))}
        </div>
      ))}
    </aside>
  );
}
