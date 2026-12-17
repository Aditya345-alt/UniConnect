"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  CornerUpLeft,
  Pencil,
  Pin,
  SmilePlus,
  Trash2,
  Check,
  X,
  PhoneCall,
  Mail,
} from "lucide-react";
import { Message, DirectMessage, User, UserRole } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { PollCard } from "./PollCard";
import { AttachmentPreview } from "./AttachmentPreview";
import { EmojiPicker } from "@/components/ui/EmojiPicker";
import { cn, formatTime, ROLE_META } from "@/lib/utils";
import Link from "next/link";

const QUICK_EMOJIS = ["👍", "🔥", "🚀", "❤️", "🎉", "😂", "🙌", "👀"];

type UnifiedMessage = (Message | DirectMessage) & {
  isPinned?: boolean;
  poll?: Message["poll"];
};

interface MessageItemProps {
  message: UnifiedMessage;
  currentUser: User;
  isDM?: boolean;
  onSelectUser: (user: User) => void;
  onReply: (msg: UnifiedMessage) => void;
  onReact: (messageId: string, emoji: string) => void;
  onEdit: (messageId: string, newContent: string) => Promise<void>;
  onDelete: (messageId: string) => void;
  onTogglePin?: (messageId: string, nextPinned: boolean) => void;
  onPreviewFile: (file: {
    url: string;
    name: string;
    type?: string | null;
    size?: number | null;
  }) => void;
}

export function MessageItem({
  message,
  currentUser,
  isDM = false,
  onSelectUser,
  onReply,
  onReact,
  onEdit,
  onDelete,
  onTogglePin,
  onPreviewFile,
}: MessageItemProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showFullEmojiPicker, setShowFullEmojiPicker] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [savingEdit, setSavingEdit] = useState(false);

  const isOwner = message.senderId === currentUser.id;
  const canModerate =
    currentUser.role === "CR" ||
    currentUser.role === "FACULTY" ||
    currentUser.role === "ADMIN";
  const canDelete = isOwner || (!isDM && canModerate);
  const canPin = !isDM && canModerate && Boolean(onTogglePin);

  const handleSaveEdit = async () => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    try {
      await onEdit(message.id, trimmed);
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  if (message.isSystem) {
    return (
      <div className="px-4 sm:px-5 py-2 flex items-center gap-3 text-xs text-[#b5bac1]">
        <PhoneCall className="w-4 h-4 text-[#23a55a] shrink-0" />
        <span className="text-[#dbdee1]">{message.content}</span>
        <span className="text-[11px] text-[#7c7f87]">
          {new Date(message.createdAt).toLocaleDateString()} {formatTime(message.createdAt)}
        </span>
      </div>
    );
  }

  const inviteMatch = message.content.match(/\/invite\/([A-Za-z0-9_-]+)/);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "group relative px-3 sm:px-4 py-2 hover:bg-[#202126] transition-colors",
        message.isPinned && "bg-amber-500/5 border-l-2 border-amber-400"
      )}
    >
      {/* Reply Preview */}
      {message.replyTo && (
        <div className="flex items-center gap-2 ml-6 sm:ml-11 mb-1 text-xs text-[#949ba4]">
          <CornerUpLeft className="w-3 h-3 shrink-0 text-[#5865f2]" />
          <span className="font-semibold text-[#b5bac1]">
            @{message.replyTo.sender.name}
          </span>
          <span className="truncate max-w-xs sm:max-w-md">
            {message.replyTo.content || message.replyTo.attachmentName || "Attachment"}
          </span>
        </div>
      )}

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onSelectUser(message.sender)}
          className="mt-0.5 shrink-0 hover:opacity-90 transition"
        >
          <Avatar
            name={message.sender.name}
            avatarUrl={message.sender.avatarUrl}
            size="md"
          />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onSelectUser(message.sender)}
              className={cn(
                "text-sm font-semibold hover:underline",
                ROLE_META[message.sender.role as UserRole]?.textClass || "text-[#f2f3f5]"
              )}
            >
              {message.sender.name}
            </button>
            <RoleBadge role={message.sender.role} compact />
            <span className="text-[11px] text-[#949ba4]">{formatTime(message.createdAt)}</span>
            {message.isEdited && (
              <span className="text-[10px] text-[#949ba4]">(edited)</span>
            )}
            {message.isPinned && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-300 font-medium">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
          </div>

          {isEditing ? (
            <div className="mt-1.5 space-y-1.5">
              <textarea
                rows={2}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSaveEdit();
                  } else if (e.key === "Escape") {
                    setIsEditing(false);
                  }
                }}
                className="w-full rounded-lg bg-[#383a40] border border-[#5865f2] px-3 py-2 text-sm text-[#f2f3f5] focus:outline-none"
              />
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={handleSaveEdit}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#5865f2] text-white font-medium"
                >
                  <Check className="w-3 h-3" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditText(message.content);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#383a40] text-[#b5bac1]"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
              </div>
            </div>
          ) : (
            message.content && (
              <p className="text-sm text-[#dbdee1] leading-relaxed whitespace-pre-wrap break-words mt-0.5">
                {message.content}
              </p>
            )
          )}

          {message.attachmentUrl && (
            <AttachmentPreview
              url={message.attachmentUrl}
              name={message.attachmentName}
              type={message.attachmentType}
              size={message.attachmentSize}
              onPreview={() =>
                onPreviewFile({
                  url: message.attachmentUrl!,
                  name: message.attachmentName || "Attachment",
                  type: message.attachmentType,
                  size: message.attachmentSize,
                })
              }
            />
          )}

          {inviteMatch && (
            <div className="mt-2 max-w-sm rounded-xl bg-[#121214] border border-white/[0.08] p-3.5 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7c7f87]">
                You&apos;ve been invited to join a Campus Space
              </p>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#5865f2]/20 text-[#5865f2] flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#f2f3f5] truncate">
                      Space Invite
                    </p>
                    <p className="text-[11px] font-mono text-[#7c7f87] truncate">
                      Code: {inviteMatch[1]}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/invite/${inviteMatch[1]}`}
                  className="px-3.5 py-1.5 rounded-lg bg-[#23a55a] hover:bg-emerald-600 text-white text-xs font-semibold shrink-0 transition"
                >
                  Join
                </Link>
              </div>
            </div>
          )}

          {message.poll && (
            <PollCard poll={message.poll} currentUserId={currentUser.id} />
          )}

          {/* Reactions row */}
          {message.reactions && message.reactions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {message.reactions.map((r) => {
                const reacted = r.userIds.includes(currentUser.id);
                return (
                  <button
                    key={r.emoji}
                    type="button"
                    onClick={() => onReact(message.id, r.emoji)}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition",
                      reacted
                        ? "bg-[#5865f2]/20 border-[#5865f2] text-white"
                        : "bg-[#2b2d31] border-white/10 text-[#b5bac1] hover:border-white/25"
                    )}
                  >
                    <span>{r.emoji}</span>
                    <span className="text-[11px] font-semibold">{r.count}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowFullEmojiPicker((v) => !v)}
                title="Add Reaction"
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#2b2d31] border border-white/10 text-[#949ba4] hover:text-white hover:border-white/25 transition"
              >
                <SmilePlus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showFullEmojiPicker && (
            <div className="mt-2 relative z-30">
              <EmojiPicker
                onSelect={(em) => {
                  onReact(message.id, em);
                  setShowFullEmojiPicker(false);
                }}
                onClose={() => setShowFullEmojiPicker(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Hover / Mobile Action Toolbar */}
      <div className="absolute -top-3 right-3 flex sm:hidden sm:group-hover:flex items-center gap-0.5 bg-[#1c1d20] border border-white/[0.08] rounded-lg p-1 shadow-xl z-10">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            title="Add Reaction"
            className="p-1.5 rounded hover:bg-[#35373c] text-[#b5bac1] hover:text-white"
          >
            <SmilePlus className="w-3.5 h-3.5" />
          </button>
          {showEmojiPicker && (
            <div className="absolute right-0 bottom-full mb-1 bg-[#1e1f22] border border-white/10 rounded-xl p-1.5 flex items-center gap-1 shadow-xl z-20">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    onReact(message.id, em);
                    setShowEmojiPicker(false);
                  }}
                  className="p-1 hover:bg-[#35373c] rounded text-sm"
                >
                  {em}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setShowEmojiPicker(false);
                  setShowFullEmojiPicker(true);
                }}
                title="More Emojis"
                className="px-1.5 py-0.5 hover:bg-[#35373c] rounded text-xs font-bold text-[#b5bac1] hover:text-white"
              >
                +
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onReply(message)}
          title="Reply"
          className="p-1.5 rounded hover:bg-[#35373c] text-[#b5bac1] hover:text-white"
        >
          <CornerUpLeft className="w-3.5 h-3.5" />
        </button>

        {canPin && (
          <button
            type="button"
            onClick={() => onTogglePin?.(message.id, !message.isPinned)}
            title={message.isPinned ? "Unpin Message" : "Pin Message"}
            className={cn(
              "p-1.5 rounded hover:bg-[#35373c]",
              message.isPinned ? "text-amber-300" : "text-[#b5bac1] hover:text-white"
            )}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
        )}

        {isOwner && !message.poll && (
          <button
            type="button"
            onClick={() => {
              setEditText(message.content);
              setIsEditing(true);
            }}
            title="Edit"
            className="p-1.5 rounded hover:bg-[#35373c] text-[#b5bac1] hover:text-white"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}

        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(message.id)}
            title="Delete"
            className="p-1.5 rounded hover:bg-[#35373c] text-[#b5bac1] hover:text-rose-400"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

