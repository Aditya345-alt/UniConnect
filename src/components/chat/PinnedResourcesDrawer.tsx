"use client";

import React, { useState } from "react";
import { FileText, Pin, X, Eye, Download } from "lucide-react";
import { Message } from "@/types";
import { ResponsiveModal } from "@/components/modals/ResponsiveModal";
import { formatBytes, formatTime, cn } from "@/lib/utils";

interface PinnedResourcesDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: Message[];
  onPreviewFile: (file: {
    url: string;
    name: string;
    type?: string | null;
    size?: number | null;
  }) => void;
}

export function PinnedResourcesDrawer({
  open,
  onClose,
  messages,
  onPreviewFile,
}: PinnedResourcesDrawerProps) {
  const [tab, setTab] = useState<"pinned" | "resources">("pinned");

  const pinned = messages.filter((m) => m.isPinned);
  const resources = messages.filter((m) => Boolean(m.attachmentUrl));

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Channel Pins & Academic Resources"
      maxWidthClass="max-w-lg"
    >
      <div className="flex gap-2 p-1 rounded-lg bg-[#1e1f22] mb-4">
        <button
          type="button"
          onClick={() => setTab("pinned")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition",
            tab === "pinned" ? "bg-[#5865f2] text-white" : "text-[#949ba4] hover:text-[#f2f3f5]"
          )}
        >
          <Pin className="w-3.5 h-3.5" /> Pinned ({pinned.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("resources")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition",
            tab === "resources" ? "bg-[#5865f2] text-white" : "text-[#949ba4] hover:text-[#f2f3f5]"
          )}
        >
          <FileText className="w-3.5 h-3.5" /> Files & Notes ({resources.length})
        </button>
      </div>

      {tab === "pinned" ? (
        pinned.length === 0 ? (
          <p className="text-xs text-[#949ba4] text-center py-8">
            No pinned messages in this channel yet.
          </p>
        ) : (
          <div className="space-y-3">
            {pinned.map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-[#1e1f22] border border-white/10 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f2f3f5]">{m.sender.name}</span>
                  <span className="text-[#949ba4]">{formatTime(m.createdAt)}</span>
                </div>
                <p className="text-xs text-[#dbdee1] whitespace-pre-wrap">{m.content}</p>
              </div>
            ))}
          </div>
        )
      ) : resources.length === 0 ? (
        <p className="text-xs text-[#949ba4] text-center py-8">
          No PDFs, lecture notes, or attachments shared here yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {resources.map((m) => (
            <div
              key={m.id}
              className="rounded-xl bg-[#1e1f22] border border-white/10 p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#f2f3f5] truncate">
                  {m.attachmentName || "Resource"}
                </p>
                <p className="text-[11px] text-[#949ba4]">
                  Shared by {m.sender.name} • {formatBytes(m.attachmentSize)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onPreviewFile({
                      url: m.attachmentUrl!,
                      name: m.attachmentName || "Resource",
                      type: m.attachmentType,
                      size: m.attachmentSize,
                    })
                  }
                  className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
                  title="Preview"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <a
                  href={m.attachmentUrl!}
                  download={m.attachmentName || "Resource"}
                  className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
                  title="Download"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </ResponsiveModal>
  );
}

