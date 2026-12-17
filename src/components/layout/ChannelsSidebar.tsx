"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Link2,
  Check,
  Hash,
  Megaphone,
  Plus,
  Volume2,
  MicOff,
  PhoneOff,
  Radio,
  Compass,
  Bell,
  Search,
} from "lucide-react";
import { Channel, DMConversation, Space, User, VoiceParticipant } from "@/types";
import { useCall } from "@/contexts/CallContext";
import { UserStatusBar } from "./UserStatusBar";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { cn } from "@/lib/utils";

interface ChannelsSidebarProps {
  mode: "space" | "home" | "notices";
  space: Space | null;
  activeChannelId: string | null;
  voiceState: Record<string, VoiceParticipant[]>;
  dmConversations: DMConversation[];
  allUsers: User[];
  activeDmPeerId: string | null;
  currentUser: User;
  unreadNotices?: number;
  onSelectChannel: (channel: Channel) => void;
  onSelectDmPeer: (peer: User) => void;
  onOpenCreateChannel: () => void;
  onOpenCreateSpace: () => void;
  onOpenNotices?: () => void;
  onOpenSearch?: () => void;
  onOpenSettings: () => void;
}

export function ChannelsSidebar({
  mode,
  space,
  activeChannelId,
  voiceState,
  dmConversations,
  allUsers,
  activeDmPeerId,
  currentUser,
  unreadNotices = 0,
  onSelectChannel,
  onSelectDmPeer,
  onOpenCreateChannel,
  onOpenCreateSpace,
  onOpenNotices,
  onOpenSearch,
  onOpenSettings,
}: ChannelsSidebarProps) {
  const { activeCall, joinVoiceChannel, hangUp, setIsMinimized } = useCall();
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [copiedInvite, setCopiedInvite] = useState(false);

  const canCreateChannel =
    currentUser.role === "CR" ||
    currentUser.role === "FACULTY" ||
    currentUser.role === "ADMIN" ||
    space?.mySpaceRole === "OWNER" ||
    space?.mySpaceRole === "MODERATOR";

  const copyInviteLink = () => {
    if (!space || typeof window === "undefined") return;
    const link = `${window.location.origin}/invite/${space.inviteCode}`;
    navigator.clipboard?.writeText(link);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  const groupedChannels = new Map<string, Channel[]>();
  if (space) {
    for (const ch of space.channels) {
      const cat = ch.category || "General";
      const list = groupedChannels.get(cat) || [];
      list.push(ch);
      groupedChannels.set(cat, list);
    }
  }

  const otherUsers = allUsers.filter((u) => u.id !== currentUser.id);

  return (
    <aside className="w-60 shrink-0 bg-[#121214] flex flex-col min-h-0 border-r border-white/[0.06]">
      {/* Header */}
      {mode === "space" && space ? (
        <div className="h-12 px-3.5 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#f2f3f5] truncate">{space.name}</h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={copyInviteLink}
              title={`Copy Invite Link (Code: ${space.inviteCode})`}
              className="p-1.5 rounded-md text-[#7c7f87] hover:text-white hover:bg-[#1e1f23]"
            >
              {copiedInvite ? (
                <Check className="w-3.5 h-3.5 text-[#23a55a]" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
            </button>
            {canCreateChannel && (
              <button
                type="button"
                onClick={onOpenCreateChannel}
                title="Create Channel"
                className="p-1.5 rounded-md text-[#7c7f87] hover:text-white hover:bg-[#1e1f23]"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : mode === "space" ? (
        <div className="h-12 px-4 border-b border-white/[0.06] flex items-center shrink-0">
          <h2 className="text-sm font-bold text-[#f2f3f5]">Campus Spaces</h2>
        </div>
      ) : (
        <div className="h-12 px-3 border-b border-white/[0.06] flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full h-8 px-2.5 rounded-md bg-[#1c1d20] hover:bg-[#222327] border border-white/[0.06] text-xs text-[#7c7f87] text-left flex items-center gap-2 transition"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="truncate">Find or start a conversation</span>
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2.5 space-y-4">
        {mode === "space" && !space ? (
          <div className="px-3 py-6 text-center space-y-3">
            <Compass className="w-8 h-8 text-[#5865f2] mx-auto" />
            <p className="text-xs text-[#7c7f87] leading-relaxed">
              No spaces yet — Create or Join with an invite code.
            </p>
            <button
              type="button"
              onClick={onOpenCreateSpace}
              className="w-full py-2 px-3 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold transition"
            >
              Create or Join Space
            </button>
          </div>
        ) : mode === "space" && space ? (
          <>
            <div className="px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-white/[0.06] flex items-center justify-between text-[11px]">
              <span className="text-[#7c7f87]">Invite Code:</span>
              <button
                type="button"
                onClick={copyInviteLink}
                className="font-mono font-semibold text-[#5865f2] hover:underline truncate max-w-[115px]"
                title="Click to copy invite link"
              >
                {copiedInvite ? "Link Copied!" : space.inviteCode}
              </button>
            </div>

            {Array.from(groupedChannels.entries()).map(([category, channels]) => {
              const isCollapsed = Boolean(collapsedCats[category]);
              return (
                <div key={category} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedCats((prev) => ({ ...prev, [category]: !isCollapsed }))
                    }
                    className="w-full flex items-center justify-between px-1.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#7c7f87] hover:text-[#dbdee1]"
                  >
                    <span className="flex items-center gap-1 truncate">
                      {isCollapsed ? (
                        <ChevronRight className="w-3 h-3 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3 h-3 shrink-0" />
                      )}
                      {category}
                    </span>
                  </button>

                  {!isCollapsed &&
                    channels.map((ch) => {
                      const isSelected = activeChannelId === ch.id;
                      const isVoice = ch.type === "VOICE";
                      const voiceUsers = voiceState[ch.id] || [];
                      const isInThisVoice = activeCall?.channelId === ch.id;
                      const unread = ch.unreadCount || 0;

                      const Icon =
                        ch.type === "NOTICE"
                          ? Megaphone
                          : ch.type === "VOICE"
                          ? Volume2
                          : Hash;

                      return (
                        <div key={ch.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (isVoice) {
                                joinVoiceChannel(ch, space.id);
                              } else {
                                onSelectChannel(ch);
                              }
                            }}
                            className={cn(
                              "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-sm transition group",
                              isSelected || isInThisVoice
                                ? "bg-[#26272c] text-white font-medium"
                                : unread > 0
                                ? "text-white font-semibold hover:bg-[#1e1f23]"
                                : "text-[#7c7f87] hover:text-[#dbdee1] hover:bg-[#1e1f23]"
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon
                                className={cn(
                                  "w-4 h-4 shrink-0",
                                  ch.type === "NOTICE"
                                    ? "text-amber-400"
                                    : isInThisVoice
                                    ? "text-[#23a55a]"
                                    : "text-[#7c7f87] group-hover:text-[#b5bac1]"
                                )}
                              />
                              <span className="truncate">{ch.name}</span>
                            </span>
                            {isVoice && voiceUsers.length > 0 ? (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#23a55a]/20 text-[#23a55a]">
                                {voiceUsers.length}
                              </span>
                            ) : !isVoice && unread > 0 && !isSelected ? (
                              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#f23f43] text-white text-[10px] font-bold flex items-center justify-center">
                                {unread}
                              </span>
                            ) : null}
                          </button>

                          {isVoice && voiceUsers.length > 0 && (
                            <div className="ml-6 mt-1 mb-1.5 space-y-1">
                              {voiceUsers.map((vp) => (
                                <div
                                  key={vp.userId}
                                  className="flex items-center justify-between gap-2 px-1.5 py-0.5 rounded text-xs text-[#b5bac1]"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <Avatar name={vp.name} avatarUrl={vp.avatarUrl} size="xs" />
                                    <span className="truncate">{vp.name}</span>
                                  </div>
                                  {vp.isMuted && <MicOff className="w-3 h-3 text-rose-400 shrink-0" />}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </>
        ) : (
          /* Home / Direct Messages List matching Discord Onyx style */
          <div className="space-y-3">
            {/* Quick Campus Navigation Rows */}
            <div className="space-y-0.5 pb-2 border-b border-white/[0.06]">
              {onOpenNotices && (
                <button
                  type="button"
                  onClick={onOpenNotices}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition",
                    mode === "notices"
                      ? "bg-[#26272c] text-white"
                      : "text-[#b5bac1] hover:bg-[#1e1f23] hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Bell className="w-4 h-4 text-[#b5bac1]" />
                    <span>Official Notices</span>
                  </span>
                  {unreadNotices > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#f23f43] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadNotices}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCreateSpace}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#b5bac1] hover:bg-[#1e1f23] hover:text-white transition"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-[#b5bac1]" />
                  <span>Spaces &amp; Invites</span>
                </span>
              </button>
            </div>

            {dmConversations.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2 text-[11px] font-semibold text-[#7c7f87] mb-1 flex items-center justify-between">
                  <span>Direct Messages</span>
                  <Plus
                    onClick={onOpenSearch}
                    className="w-3.5 h-3.5 cursor-pointer hover:text-white"
                  />
                </p>
                {dmConversations.map((conv) => (
                  <button
                    key={conv.peer.id}
                    type="button"
                    onClick={() => onSelectDmPeer(conv.peer)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition",
                      activeDmPeerId === conv.peer.id
                        ? "bg-[#26272c] text-white"
                        : "text-[#b5bac1] hover:bg-[#1e1f23] hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={conv.peer.name}
                        avatarUrl={conv.peer.avatarUrl}
                        status={conv.peer.status}
                        size="sm"
                        showStatus
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{conv.peer.name}</p>
                        <p className="text-[11px] text-[#7c7f87] truncate">
                          {conv.lastMessage.content}
                        </p>
                      </div>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#f23f43] text-white text-[10px] font-bold flex items-center justify-center">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-0.5">
              <p className="px-2 text-[11px] font-semibold text-[#7c7f87] mb-1">
                Registered Members
              </p>
              {otherUsers.length === 0 ? (
                <p className="px-2 py-4 text-xs text-[#7c7f87]">
                  No other registered users yet. Invite classmates to join UniConnect!
                </p>
              ) : (
                otherUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onSelectDmPeer(u)}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition",
                      activeDmPeerId === u.id
                        ? "bg-[#26272c] text-white"
                        : "text-[#b5bac1] hover:bg-[#1e1f23] hover:text-white"
                    )}
                  >
                    <Avatar
                      name={u.name}
                      avatarUrl={u.avatarUrl}
                      status={u.status}
                      size="sm"
                      showStatus
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium truncate">{u.name}</span>
                        <RoleBadge role={u.role} compact />
                      </div>
                      <p className="text-[10px] text-[#7c7f87] truncate">
                        {u.rollNumber || u.department || "Campus Member"}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {activeCall && (
        <div className="mx-2 mb-1 px-3 py-2 rounded-xl bg-[#1c1d20] border border-[#23a55a]/30 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="min-w-0 text-left flex-1"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#23a55a]">
              <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" />
              <span className="truncate">Voice Connected</span>
            </div>
            <p className="text-[11px] text-[#7c7f87] truncate">{activeCall.title}</p>
          </button>
          <button
            type="button"
            onClick={hangUp}
            title="Disconnect"
            className="p-1.5 rounded-lg hover:bg-[#26272c] text-[#b5bac1] hover:text-rose-400"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>
      )}

      <UserStatusBar onOpenSettings={onOpenSettings} />
    </aside>
  );
}
