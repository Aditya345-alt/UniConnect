"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  Laptop,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type DetectedOS = "Windows" | "macOS" | "Android" | "iOS" | "Linux";

function detectClientOS(): DetectedOS {
  if (typeof navigator === "undefined") return "Windows";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "iOS";
  if (/android/.test(ua)) return "Android";
  if (/mac os|macintosh/.test(ua)) return "macOS";
  if (/linux/.test(ua)) return "Linux";
  return "Windows";
}

interface DownloadModalProps {
  open: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  onPromptConsumed: () => void;
  onOpenBrowserApp: () => void;
  onClose: () => void;
}

export function DownloadModal({
  open,
  deferredPrompt,
  isInstalled,
  onPromptConsumed,
  onOpenBrowserApp,
  onClose,
}: DownloadModalProps) {
  const [os, setOs] = useState<DetectedOS>("Windows");
  const [installing, setInstalling] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    setOs(detectClientOS());
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallSuccess(true);
      }
      onPromptConsumed();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="relative z-10 w-full max-w-lg rounded-3xl bg-[#121324]/95 backdrop-blur-xl border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close download modal"
              className="absolute top-4 right-4 p-2 rounded-full text-[#949ba4] hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <img
                src="/logo.png"
                alt="UniConnect Logo"
                className="w-12 h-12 object-contain drop-shadow-[0_0_16px_rgba(255,46,85,0.45)]"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white">Get UniConnect App</h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#5865f2]/20 border border-[#5865f2]/40 text-[10px] font-semibold text-indigo-200">
                    Detected: {os}
                  </span>
                </div>
                <p className="text-xs text-[#b5bac1]">
                  Install as a fast standalone desktop or mobile PWA app
                </p>
              </div>
            </div>

            {isInstalled || installSuccess ? (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/35 p-4 flex items-center gap-3 mb-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">UniConnect is ready!</p>
                  <p className="text-xs text-emerald-200">
                    Launch UniConnect from your desktop dock or home screen anytime.
                  </p>
                </div>
              </div>
            ) : deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#ff2e55] hover:bg-[#ff1843] text-white text-sm font-semibold shadow-[0_0_28px_rgba(255,46,85,0.45)] transition mb-4"
              >
                <Download className="w-4 h-4" />
                {installing ? "Installing UniConnect..." : `Install UniConnect for ${os}`}
              </button>
            ) : null}

            {/* Platform Instructions */}
            <div className="space-y-3">
              {os === "iOS" ? (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Smartphone className="w-4 h-4 text-[#ff2e55]" />
                    Install on iPhone & iPad (Safari)
                  </div>
                  <ol className="text-xs text-[#b5bac1] space-y-1.5 list-decimal list-inside">
                    <li>
                      Open this page in <strong className="text-white">Safari</strong>.
                    </li>
                    <li className="flex items-center gap-1.5 flex-wrap">
                      <span>Tap the</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-white font-medium">
                        <Share className="w-3 h-3" /> Share
                      </span>
                      <span>button at the bottom bar.</span>
                    </li>
                    <li>
                      Scroll down and tap{" "}
                      <strong className="text-white">Add to Home Screen</strong>, then tap{" "}
                      <strong className="text-white">Add</strong>.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {os === "Android" ? (
                      <Smartphone className="w-4 h-4 text-[#5865f2]" />
                    ) : (
                      <Laptop className="w-4 h-4 text-[#5865f2]" />
                    )}
                    {os} App Installation (PWA)
                  </div>
                  <p className="text-xs text-[#b5bac1] leading-relaxed">
                    {deferredPrompt
                      ? "Click the Install button above to add UniConnect directly to your taskbar, dock, or app drawer with offline-ready launch and full-screen voice lounges."
                      : os === "Android"
                      ? "Open the browser menu (⋮) in Chrome and tap \"Install app\" or \"Add to Home screen\"."
                      : "In Chrome or Edge, click the Install icon (⊕) on the right side of the address bar, or open Menu → Save and share → Install UniConnect."}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBrowserApp();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-white text-[#090b1a] hover:bg-zinc-200 text-xs font-semibold transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#ff2e55]" />
                  Open in Browser
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
