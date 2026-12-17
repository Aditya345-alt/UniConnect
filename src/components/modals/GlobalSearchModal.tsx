"use client";

import React, { useEffect, useState } from "react";
import { Search, Users, MessageSquare, FileText, ArrowRight, Download } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { apiFetch } from "@/lib/api";
import { Message, User } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { formatBytes, formatTime } from "@/lib/utils";

interface SearchMessageHit extends Message {
  channel: {
    id: string;
    name: string;
    spaceId: string;
    space: { id: string; name: string };
  };
}

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectUser: (user: User) => void;
  onJumpToChannel: (spaceId: string, channelId: string) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  onSelectUser,
  onJumpToChannel,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<SearchMessageHit[]>([]);
  const [files, setFiles] = useState<SearchMessageHit[]>([]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setUsers([]);
      setMessages([]);
      setFiles([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{
          users: User[];
          messages: SearchMessageHit[];
          files: SearchMessageHit[];
        }>(`/api/search?q=${encodeURIComponent(trimmed)}`);
        setUsers(res.users);
        setMessages(res.messages);
        setFiles(res.files);
      } catch {
        // Ignore
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [open, query]);

  const hasResults = users.length > 0 || messages.length > 0 || files.length > 0;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Search UniConnect"
      subtitle="Find registered students, messages, and shared study files"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#949ba4] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, roll number, message text, or file name..."
            className="w-full rounded-xl bg-[#1e1f22] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
          />
        </div>

        <div className="max-h-[55dvh] overflow-y-auto space-y-5 pr-1">
          {!query.trim() ? (
            <p className="text-xs text-[#949ba4] text-center py-8">
              Type a keyword, student name, or roll number to search across UniConnect.
            </p>
          ) : loading ? (
            <p className="text-xs text-[#949ba4] text-center py-8">Searching...</p>
          ) : !hasResults ? (
            <p className="text-xs text-[#949ba4] text-center py-8">
              No matching users, messages, or files found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <>
              {users.length > 0 && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                    <Users className="w-3.5 h-3.5" /> Campus Members ({users.length})
                  </h4>
                  {users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onSelectUser(u);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] border border-white/5 text-left transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={u.name}
                          avatarUrl={u.avatarUrl}
                          status={u.status}
                          size="sm"
                          showStatus
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#f2f3f5] truncate">
                              {u.name}
                            </span>
                            <RoleBadge role={u.role} compact />
                          </div>
                          <p className="text-[11px] text-[#949ba4] truncate">
                            {u.rollNumber || u.email} • {u.department}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#949ba4] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                    <FileText className="w-3.5 h-3.5" /> Shared Files & Notes ({files.length})
                  </h4>
                  {files.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#1e1f22] border border-white/5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#f2f3f5] truncate">
                          {f.attachmentName}
                        </p>
                        <p className="text-[11px] text-[#949ba4] truncate">
                          {f.channel.space.name} • #{f.channel.name} • {formatBytes(f.attachmentSize)}
                        </p>
                      </div>
                      <a
                        href={f.attachmentUrl!}
                        download={f.attachmentName || "file"}
                        className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-white shrink-0"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {messages.length > 0 && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                    <MessageSquare className="w-3.5 h-3.5" /> Messages ({messages.length})
                  </h4>
                  {messages.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onJumpToChannel(m.channel.spaceId, m.channelId);
                        onClose();
                      }}
                      className="w-full p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] border border-white/5 text-left space-y-1 transition"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#949ba4]">
                        <span>
                          <strong className="text-[#f2f3f5]">{m.sender.name}</strong> in{" "}
                          {m.channel.space.name} • #{m.channel.name}
                        </span>
                        <span>{formatTime(m.createdAt)}</span>
                      </div>
                      <p className="text-xs text-[#dbdee1] line-clamp-2">{m.content}</p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ResponsiveModal>
  );
}
