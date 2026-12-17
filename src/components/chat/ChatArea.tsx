"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Hash,
  Megaphone,
  Menu,
  Phone,
  Pin,
  Search,
  Users,
  Video,
  X,
  ShieldAlert,
  Compass,
} from "lucide-react";
import { Channel, DirectMessage, Message, User } from "@/types";
import { apiFetch } from "@/lib/api";
import { useSocket } from "@/contexts/SocketContext";
import { useCall } from "@/contexts/CallContext";
import { MessageItem } from "./MessageItem";
import { MessageComposer } from "./MessageComposer";
import { PinnedResourcesDrawer } from "./PinnedResourcesDrawer";
import { CreatePollModal } from "@/components/modals/CreatePollModal";
import { PdfViewerModal } from "@/components/modals/PdfViewerModal";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { CompactCallBar } from "@/components/call/CompactCallBar";
import { formatDateDivider, STATUS_META } from "@/lib/utils";

interface ChatAreaProps {
  mode: "channel" | "dm";
  channel?: Channel | null;
  dmPeer?: User | null;
  currentUser: User;
  compactHeader?: boolean;
  onOpenLeftDrawer?: () => void;
  onOpenMembersDrawer?: () => void;
  onToggleDesktopMembers?: () => void;
  onOpenCreateSpace?: () => void;
  onSelectUser: (user: User) => void;
}

export function ChatArea({
  mode,
  channel,
  dmPeer,
  currentUser,
  compactHeader = false,
  onOpenLeftDrawer,
  onOpenMembersDrawer,
  onToggleDesktopMembers,
  onOpenCreateSpace,
  onSelectUser,
}: ChatAreaProps) {
  const { socket } = useSocket();
  const { startDMCall } = useCall();

  const [messages, setMessages] = useState<Array<Message | DirectMessage>>([]);
  const [loading, setLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [pinsDrawerOpen, setPinsDrawerOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<{
    url: string;
    name: string;
    type?: string | null;
    size?: number | null;
  } | null>(null);
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    senderName: string;
    preview: string;
  } | null>(null);
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async () => {
    if (mode === "channel" && channel) {
      setLoading(true);
      try {
        const query = searchQuery.trim()
          ? `?search=${encodeURIComponent(searchQuery.trim())}`
          : "";
        const res = await apiFetch<{ messages: Message[] }>(
          `/api/channels/${channel.id}/messages${query}`
        );
        setMessages(res.messages);
      } finally {
        setLoading(false);
      }
    } else if (mode === "dm" && dmPeer) {
      setLoading(true);
      try {
        const res = await apiFetch<{ messages: DirectMessage[] }>(`/api/dms/${dmPeer.id}`);
        setMessages(res.messages);
      } finally {
        setLoading(false);
      }
    } else {
      setMessages([]);
    }
  }, [channel, dmPeer, mode, searchQuery]);

  useEffect(() => {
    setReplyTarget(null);
    setTypingUsers({});
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    if (!socket) return;

    if (mode === "channel" && channel) {
      socket.emit("channel:join", channel.id);

      const onNew = (msg: Message) => {
        if (msg.channelId !== channel.id) return;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        apiFetch(`/api/channels/${channel.id}/read`, { method: "POST" }).catch(() => {});
      };
      const onUpdate = (msg: Message) => {
        if (msg.channelId !== channel.id) return;
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
      };
      const onDelete = (data: { channelId: string; messageId: string }) => {
        if (data.channelId !== channel.id) return;
        setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
      };
      const onReaction = (data: {
        channelId: string;
        messageId: string;
        reactions: Message["reactions"];
      }) => {
        if (data.channelId !== channel.id) return;
        setMessages((prev) =>
          prev.map((m) => (m.id === data.messageId ? { ...m, reactions: data.reactions } : m))
        );
      };
      const onPollUpdate = (data: {
        channelId: string;
        messageId: string;
        poll: Message["poll"];
      }) => {
        if (data.channelId !== channel.id) return;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === data.messageId ? ({ ...m, poll: data.poll } as Message) : m
          )
        );
      };
      const onTyping = (data: {
        channelId: string;
        userId: string;
        userName: string;
        isTyping: boolean;
      }) => {
        if (data.channelId !== channel.id || data.userId === currentUser.id) return;
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (data.isTyping) next[data.userId] = data.userName;
          else delete next[data.userId];
          return next;
        });
      };

      socket.on("message:new", onNew);
      socket.on("message:update", onUpdate);
      socket.on("message:delete", onDelete);
      socket.on("message:reaction", onReaction);
      socket.on("poll:update", onPollUpdate);
      socket.on("typing:update", onTyping);

      return () => {
        socket.emit("channel:leave", channel.id);
        socket.off("message:new", onNew);
        socket.off("message:update", onUpdate);
        socket.off("message:delete", onDelete);
        socket.off("message:reaction", onReaction);
        socket.off("poll:update", onPollUpdate);
        socket.off("typing:update", onTyping);
      };
    }

    if (mode === "dm" && dmPeer) {
      const matchesConversation = (dm: DirectMessage) =>
        (dm.senderId === currentUser.id && dm.receiverId === dmPeer.id) ||
        (dm.senderId === dmPeer.id && dm.receiverId === currentUser.id);

      const onDmNew = (dm: DirectMessage) => {
        if (!matchesConversation(dm)) return;
        setMessages((prev) => (prev.some((m) => m.id === dm.id) ? prev : [...prev, dm]));
      };
      const onDmUpdate = (dm: DirectMessage) => {
        if (!matchesConversation(dm)) return;
        setMessages((prev) => prev.map((m) => (m.id === dm.id ? dm : m)));
      };
      const onDmDelete = (data: { dmId: string }) => {
        setMessages((prev) => prev.filter((m) => m.id !== data.dmId));
      };
      const onDmReaction = (data: { dmId: string; reactions: DirectMessage["reactions"] }) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === data.dmId ? { ...m, reactions: data.reactions } : m))
        );
      };
      const onDmTyping = (data: { fromUserId: string; userName: string; isTyping: boolean }) => {
        if (data.fromUserId !== dmPeer.id) return;
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (data.isTyping) next[data.fromUserId] = data.userName;
          else delete next[data.fromUserId];
          return next;
        });
      };

      socket.on("dm:new", onDmNew);
      socket.on("dm:update", onDmUpdate);
      socket.on("dm:delete", onDmDelete);
      socket.on("dm:reaction", onDmReaction);
      socket.on("dm:typing", onDmTyping);

      return () => {
        socket.off("dm:new", onDmNew);
        socket.off("dm:update", onDmUpdate);
        socket.off("dm:delete", onDmDelete);
        socket.off("dm:reaction", onDmReaction);
        socket.off("dm:typing", onDmTyping);
      };
    }
  }, [channel, currentUser.id, dmPeer, mode, socket]);

  // Empty state when no space/channel or no DM target is active
  if ((mode === "channel" && !channel) || (mode === "dm" && !dmPeer)) {
    return (
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#1a1a1e]">
        {!compactHeader && (
          <header className="h-12 px-3 sm:px-4 border-b border-white/[0.06] flex items-center gap-2 shrink-0 bg-[#1a1a1e]">
            {onOpenLeftDrawer && (
              <button
                type="button"
                onClick={onOpenLeftDrawer}
                className="md:hidden p-1.5 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40]"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <span className="text-sm font-semibold text-[#f2f3f5]">UniConnect</span>
          </header>
        )}
        <CompactCallBar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#5865f2]/20 text-[#5865f2] flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-[#f2f3f5]">
            {mode === "channel"
              ? "No spaces yet — Create or Join with an invite code"
              : "No direct messages yet"}
          </h2>
          <p className="text-xs text-[#949ba4] max-w-sm">
            {mode === "channel"
              ? "Create your department or club space, or paste an invite code to join classmates."
              : "Select any registered campus member from the sidebar or search to start a conversation."}
          </p>
          {mode === "channel" && onOpenCreateSpace && (
            <button
              type="button"
              onClick={onOpenCreateSpace}
              className="mt-1 px-4 py-2 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold transition"
            >
              Create or Join Space
            </button>
          )}
        </div>
      </div>
    );
  }

  const isNoticeChannel = mode === "channel" && channel?.type === "NOTICE";
  const canPostInNotice = currentUser.role === "FACULTY" || currentUser.role === "ADMIN";
  const isReadOnly = Boolean(isNoticeChannel && !canPostInNotice);

  const handleSend = async (payload: {
    content: string;
    attachmentUrl?: string | null;
    attachmentName?: string | null;
    attachmentType?: string | null;
    attachmentSize?: number | null;
    replyToId?: string | null;
  }) => {
    if (mode === "channel" && channel) {
      await apiFetch(`/api/channels/${channel.id}/messages`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } else if (mode === "dm" && dmPeer) {
      await apiFetch(`/api/dms/${dmPeer.id}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    if (mode === "channel") {
      await apiFetch(`/api/messages/${messageId}/reactions`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });
    } else {
      await apiFetch(`/api/dms/item/${messageId}/reactions`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });
    }
  };

  const handleEdit = async (messageId: string, content: string) => {
    if (mode === "channel") {
      await apiFetch(`/api/messages/${messageId}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
      });
    } else {
      await apiFetch(`/api/dms/item/${messageId}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
      });
    }
  };

  const handleDelete = async (messageId: string) => {
    if (mode === "channel") {
      await apiFetch(`/api/messages/${messageId}`, { method: "DELETE" });
    } else {
      await apiFetch(`/api/dms/item/${messageId}`, { method: "DELETE" });
    }
  };

  const handleTogglePin = async (messageId: string, nextPinned: boolean) => {
    await apiFetch(`/api/messages/${messageId}`, {
      method: "PATCH",
      body: JSON.stringify({ isPinned: nextPinned }),
    });
  };

  const handleTyping = (isTyping: boolean) => {
    if (!socket) return;
    const evt = isTyping ? "typing:start" : "typing:stop";
    if (mode === "channel" && channel) {
      socket.emit(evt, { channelId: channel.id });
    } else if (mode === "dm" && dmPeer) {
      socket.emit(evt, { targetUserId: dmPeer.id });
    }
  };

  const filteredMessages =
    mode === "dm" && searchQuery.trim()
      ? messages.filter((m) =>
          m.content.toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
      : messages;

  const typingList = Object.values(typingUsers);

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#1a1a1e]">
      {!compactHeader && (
        <header className="h-12 px-3 sm:px-4 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0 bg-[#1a1a1e]">
          <div className="flex items-center gap-2 min-w-0">
            {onOpenLeftDrawer && (
              <button
                type="button"
                onClick={onOpenLeftDrawer}
                className="md:hidden p-1.5 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40]"
                aria-label="Open Spaces & Channels"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            {mode === "channel" && channel ? (
              <>
                {channel.type === "NOTICE" ? (
                  <Megaphone className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <Hash className="w-5 h-5 text-[#949ba4] shrink-0" />
                )}
                <h1 className="text-sm sm:text-base font-semibold text-[#f2f3f5] truncate">
                  {channel.name}
                </h1>
                {channel.topic && (
                  <span className="hidden lg:inline-block text-xs text-[#949ba4] border-l border-white/10 pl-2.5 truncate max-w-md">
                    {channel.topic}
                  </span>
                )}
              </>
            ) : dmPeer ? (
              <button
                type="button"
                onClick={() => onSelectUser(dmPeer)}
                className="flex items-center gap-2 min-w-0 hover:opacity-90"
              >
                <Avatar
                  name={dmPeer.name}
                  avatarUrl={dmPeer.avatarUrl}
                  status={dmPeer.status}
                  size="sm"
                  showStatus
                />
                <div className="text-left min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#f2f3f5] truncate">
                      {dmPeer.name}
                    </span>
                    <RoleBadge role={dmPeer.role} compact />
                  </div>
                  <p className="text-[10px] text-[#949ba4] hidden sm:block">
                    {STATUS_META[dmPeer.status]?.label} • {dmPeer.department || "Campus Member"}
                  </p>
                </div>
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {mode === "dm" && dmPeer && (
              <>
                <button
                  type="button"
                  onClick={() => startDMCall(dmPeer, "audio")}
                  title="Start Voice Call"
                  className="p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40] transition"
                >
                  <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => startDMCall(dmPeer, "video")}
                  title="Start Video Call"
                  className="p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40] transition"
                >
                  <Video className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            )}

            {mode === "channel" && (
              <button
                type="button"
                onClick={() => setPinsDrawerOpen(true)}
                title="Pinned Messages & Academic Resources"
                className="p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40] transition"
              >
                <Pin className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setSearchQuery("");
              }}
              title="Search Channel Messages"
              className="p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#383a40] transition"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {(mode === "channel" || (mode === "dm" && onOpenMembersDrawer)) && (
              <>
                {mode === "channel" && onToggleDesktopMembers && (
                  <button
                    type="button"
                    onClick={onToggleDesktopMembers}
                    title="Toggle Members List"
                    className="hidden lg:inline-flex p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#26272c] transition"
                  >
                    <Users className="w-5 h-5" />
                  </button>
                )}
                {onOpenMembersDrawer && (
                  <button
                    type="button"
                    onClick={onOpenMembersDrawer}
                    title={mode === "dm" ? "View Profile Sidebar" : "Open Members"}
                    className="lg:hidden p-2 rounded-lg text-[#b5bac1] hover:text-white hover:bg-[#26272c] transition"
                  >
                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                )}
              </>
            )}
          </div>
        </header>
      )}

      {searchOpen && (
        <div className="px-4 py-2 bg-[#121214] border-b border-white/[0.06] flex items-center gap-2 shrink-0">
          <Search className="w-4 h-4 text-[#949ba4]" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchOpen(false);
                setSearchQuery("");
              }
            }}
            placeholder="Search messages or shared files in this chat..."
            className="flex-1 bg-transparent text-xs sm:text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="text-[#949ba4] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <CompactCallBar />

      {isNoticeChannel && (
        <div className="mx-3 sm:mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2.5 text-xs text-amber-200 shrink-0">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Verified Campus Notice Board</strong> — Official announcements are posted by
            Faculty & Administration only.
          </span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto py-3 space-y-0.5">
        {loading ? (
          <div className="flex items-center justify-center h-full text-xs text-[#949ba4]">
            Loading messages...
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#5865f2]/20 text-[#5865f2] flex items-center justify-center mb-3">
              {mode === "channel" ? <Hash className="w-6 h-6" /> : <Users className="w-6 h-6" />}
            </div>
            <h3 className="text-base font-bold text-[#f2f3f5]">
              {searchQuery ? "No matching messages" : "No messages yet — Say hello!"}
            </h3>
            <p className="text-xs text-[#949ba4] mt-1 max-w-sm">
              {searchQuery
                ? `No messages matched "${searchQuery}".`
                : mode === "channel"
                ? `Start the conversation in #${channel?.name}. Share notes, start a poll, or collaborate.`
                : `Send your first direct message to ${dmPeer?.name}.`}
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, idx) => {
            const prev = filteredMessages[idx - 1];
            const showDate =
              !prev ||
              new Date(prev.createdAt).toDateString() !==
                new Date(msg.createdAt).toDateString();

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="flex items-center gap-3 px-4 my-3">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="text-[11px] font-semibold text-[#949ba4]">
                      {formatDateDivider(msg.createdAt)}
                    </span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>
                )}
                <MessageItem
                  message={msg}
                  currentUser={currentUser}
                  isDM={mode === "dm"}
                  onSelectUser={onSelectUser}
                  onReply={(m) =>
                    setReplyTarget({
                      id: m.id,
                      senderName: m.sender.name,
                      preview: m.content || m.attachmentName || "Attachment",
                    })
                  }
                  onReact={handleReact}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onTogglePin={mode === "channel" ? handleTogglePin : undefined}
                  onPreviewFile={setPreviewFile}
                />
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {typingList.length > 0 && (
        <div className="px-4 pb-1 text-[11px] text-[#b5bac1] flex items-center gap-1.5 shrink-0">
          <span className="inline-flex gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5865f2] animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#5865f2] animate-bounce [animation-delay:120ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#5865f2] animate-bounce [animation-delay:240ms]" />
          </span>
          <span>
            <strong>{typingList.join(", ")}</strong>{" "}
            {typingList.length === 1 ? "is" : "are"} typing...
          </span>
        </div>
      )}

      <MessageComposer
        placeholder={
          mode === "channel" && channel
            ? `Message #${channel.name}`
            : `Message @${dmPeer?.name}`
        }
        isReadOnly={isReadOnly}
        readOnlyReason="Only Faculty and Admins can post announcements in #official-notices."
        allowPoll={mode === "channel" && !isReadOnly}
        replyTarget={replyTarget}
        onCancelReply={() => setReplyTarget(null)}
        onOpenPollModal={() => setPollModalOpen(true)}
        onTyping={handleTyping}
        onSend={handleSend}
      />

      {mode === "channel" && channel && (
        <>
          <PinnedResourcesDrawer
            open={pinsDrawerOpen}
            onClose={() => setPinsDrawerOpen(false)}
            messages={messages as Message[]}
            onPreviewFile={setPreviewFile}
          />
          <CreatePollModal
            open={pollModalOpen}
            channelId={channel.id}
            channelName={channel.name}
            onClose={() => setPollModalOpen(false)}
          />
        </>
      )}

      <PdfViewerModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
