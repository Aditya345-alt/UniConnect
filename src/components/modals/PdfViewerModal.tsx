"use client";

import React from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { formatBytes } from "@/lib/utils";

interface PdfViewerModalProps {
  file: {
    url: string;
    name: string;
    type?: string | null;
    size?: number | null;
  } | null;
  onClose: () => void;
}

export function PdfViewerModal({ file, onClose }: PdfViewerModalProps) {
  const isImage = file?.type?.startsWith("image/");
  const isPdf = file?.type === "application/pdf" || file?.name.toLowerCase().endsWith(".pdf");

  return (
    <ResponsiveModal
      open={Boolean(file)}
      onClose={onClose}
      title={file?.name || "Resource Preview"}
      subtitle={file?.size ? formatBytes(file.size) : undefined}
      maxWidthClass="max-w-4xl"
    >
      {file && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2">
            <a
              href={file.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#383a40] hover:bg-[#404249] text-xs font-medium text-[#f2f3f5]"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open in Tab
            </a>
            <a
              href={file.url}
              download={file.name}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-xs font-medium text-white"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </a>
          </div>

          {isImage ? (
            <div className="bg-[#1e1f22] rounded-xl p-2 flex items-center justify-center max-h-[68dvh] overflow-auto">
              <img
                src={file.url}
                alt={file.name}
                className="max-w-full max-h-[64dvh] rounded-lg object-contain"
              />
            </div>
          ) : isPdf ? (
            <div className="bg-[#1e1f22] rounded-xl overflow-hidden border border-white/10 h-[65dvh]">
              <iframe src={file.url} title={file.name} className="w-full h-full" />
            </div>
          ) : (
            <div className="bg-[#1e1f22] rounded-xl p-8 text-center space-y-3 border border-white/5">
              <FileText className="w-12 h-12 text-[#5865f2] mx-auto" />
              <p className="text-sm text-[#dbdee1]">
                Inline preview is available for PDFs and images. Click Download to view{" "}
                <strong>{file.name}</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </ResponsiveModal>
  );
}

