"use client";

import React from "react";
import { FileText, Download, Eye, FileArchive, FileSpreadsheet } from "lucide-react";
import { formatBytes } from "@/lib/utils";

interface AttachmentPreviewProps {
  url: string;
  name?: string | null;
  type?: string | null;
  size?: number | null;
  onPreview: () => void;
}

export function AttachmentPreview({
  url,
  name,
  type,
  size,
  onPreview,
}: AttachmentPreviewProps) {
  const displayName = name || "Attachment";
  const isImage = type?.startsWith("image/") || /\.(png|jpe?g|gif|webp)$/i.test(displayName);
  const isPdf = type === "application/pdf" || displayName.toLowerCase().endsWith(".pdf");
  const isArchive = /\.(zip|rar|7z)$/i.test(displayName);

  if (isImage) {
    return (
      <div className="mt-2 max-w-sm">
        <button
          type="button"
          onClick={onPreview}
          className="block rounded-xl overflow-hidden border border-white/10 hover:border-[#5865f2]/60 transition bg-[#1e1f22]"
        >
          <img
            src={url}
            alt={displayName}
            className="max-h-64 w-auto object-cover"
          />
        </button>
      </div>
    );
  }

  const extLabel = displayName.includes(".")
    ? displayName.split(".").pop()?.toUpperCase() || "FILE"
    : "FILE";

  const Icon = isArchive ? FileArchive : isPdf ? FileText : FileSpreadsheet;

  return (
    <div className="mt-2 max-w-md rounded-xl bg-[#121214] border border-white/[0.08] p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-[#5865f2]/20 text-[#5865f2] flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#f2f3f5] truncate">{displayName}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1e1f22] text-[#b5bac1]">
              {extLabel}
            </span>
            {size ? (
              <span className="text-[11px] text-[#949ba4]">{formatBytes(size)}</span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isPdf && (
          <button
            type="button"
            onClick={onPreview}
            title="Preview PDF"
            className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5] transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
        <a
          href={url}
          download={displayName}
          title="Download File"
          className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5] transition"
        >
          <Download className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

