"use client";

import React, { useRef, useState } from "react";
import {
  BarChart2,
  Lock,
  Paperclip,
  Send,
  Smile,
  X,
  FileText,
  Loader2,
} from "lucide-react";
import { uploadFile } from "@/lib/api";
import { formatBytes } from "@/lib/utils";
import { EmojiPicker } from "@/components/ui/EmojiPicker";

interface ReplyTarget {
  id: string;
  senderName: string;
  preview: string;
}

interface MessageComposerProps {
  placeholder: string;
  isReadOnly?: boolean;
  readOnlyReason?: string;
  allowPoll?: boolean;
  replyTarget: ReplyTarget | null;
  onCancelReply: () => void;
  onOpenPollModal?: () => void;
  onTyping: (isTyping: boolean) => void;
  onSend: (payload: {
    content: string;
    attachmentUrl?: string | null;
    attachmentName?: string | null;
    attachmentType?: string | null;
    attachmentSize?: number | null;
    replyToId?: string | null;
  }) => Promise<void>;
}

export function MessageComposer({
  placeholder,
  isReadOnly = false,
  readOnlyReason = "You have read-only access to this channel.",
  allowPoll = false,
  replyTarget,
  onCancelReply,
  onOpenPollModal,
  onTyping,
  onSend,
}: MessageComposerProps) {
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{
    url: string;
    name: string;
    type: string;
    size: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const insertEmojiAtCursor = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((c) => c + emoji);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + emoji + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const res = await uploadFile(file);
      setAttachment(res);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleTextChange = (val: string) => {
    setContent(val);
    onTyping(val.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping(false), 2000);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isReadOnly || sending || uploading) return;
    const trimmed = content.trim();
    if (!trimmed && !attachment) return;

    setSending(true);
    onTyping(false);
    try {
      await onSend({
        content: trimmed,
        attachmentUrl: attachment?.url || null,
        attachmentName: attachment?.name || null,
        attachmentType: attachment?.type || null,
        attachmentSize: attachment?.size || null,
        replyToId: replyTarget?.id || null,
      });
      setContent("");
      setAttachment(null);
      onCancelReply();
    } finally {
      setSending(false);
    }
  };

  if (isReadOnly) {
    return (
      <div className="px-3 sm:px-4 pb-3 pt-1 safe-bottom shrink-0">
        <div className="rounded-xl bg-[#2b2d31] border border-white/10 px-4 py-3 flex items-center gap-2.5 text-xs text-[#949ba4]">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{readOnlyReason}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3 sm:px-4 pb-3 pt-1 safe-bottom shrink-0 relative">
      {/* Reply Banner */}
      {replyTarget && (
        <div className="flex items-center justify-between bg-[#2b2d31] border border-b-0 border-white/10 rounded-t-xl px-3.5 py-2 text-xs">
          <div className="truncate text-[#b5bac1]">
            Replying to <strong className="text-[#f2f3f5]">{replyTarget.senderName}</strong>:{" "}
            <span className="text-[#949ba4]">{replyTarget.preview}</span>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="text-[#949ba4] hover:text-white ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pending Attachment Preview */}
      {attachment && (
        <div className="flex items-center justify-between bg-[#2b2d31] border border-white/10 rounded-xl px-3 py-2 mb-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#5865f2] shrink-0" />
            <span className="text-[#f2f3f5] font-medium truncate">{attachment.name}</span>
            <span className="text-[#949ba4] shrink-0">({formatBytes(attachment.size)})</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="text-[#949ba4] hover:text-rose-400 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {uploadError && (
        <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-1.5 mb-2">
          {uploadError}
        </div>
      )}

      {/* Searchable Emoji Picker */}
      {showEmojis && (
        <div className="absolute right-3 sm:right-4 bottom-full mb-2 z-30">
          <EmojiPicker
            onSelect={(em) => {
              insertEmojiAtCursor(em);
            }}
            onClose={() => setShowEmojis(false)}
          />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 bg-[#222327] border border-white/[0.08] px-2.5 sm:px-3 py-2 ${
          replyTarget ? "rounded-b-xl" : "rounded-xl"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Upload PDF or image (PNG, JPEG, WebP • max 10 MB)"
          className="p-1.5 rounded-lg text-[#b5bac1] hover:text-[#f2f3f5] hover:bg-[#404249] transition shrink-0"
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#5865f2]" />
          ) : (
            <Paperclip className="w-5 h-5" />
          )}
        </button>

        {allowPoll && onOpenPollModal && (
          <button
            type="button"
            onClick={onOpenPollModal}
            title="Create Classroom Poll"
            className="p-1.5 rounded-lg text-[#b5bac1] hover:text-[#f2f3f5] hover:bg-[#404249] transition shrink-0"
          >
            <BarChart2 className="w-5 h-5" />
          </button>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={content}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none resize-none max-h-28 py-1"
        />

        <button
          type="button"
          onClick={() => setShowEmojis((v) => !v)}
          title="Insert Emoji"
          className="p-1.5 rounded-lg text-[#b5bac1] hover:text-[#f2f3f5] hover:bg-[#404249] transition shrink-0"
        >
          <Smile className="w-5 h-5" />
        </button>

        <button
          type="submit"
          disabled={sending || uploading || (!content.trim() && !attachment)}
          className="p-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-40 text-white transition shrink-0"
          title="Send Message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

