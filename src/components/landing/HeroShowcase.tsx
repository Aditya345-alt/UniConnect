"use client";

import React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Bell,
  Coffee,
  Gamepad2,
  Hash,
  Headphones,
  Laptop,
  Mic,
  Music,
  PhoneCall,
  Pin,
  Plus,
  Settings,
  Smile,
  Users,
  Volume2,
  X,
} from "lucide-react";

const DESKTOP_CHANNELS = [
  { name: "announcements", active: false, voice: false },
  { name: "general-chat", active: true, voice: false },
  { name: "study-sessions", active: false, voice: false },
  { name: "campus-clubs", active: false, voice: false },
  { name: "Study Hall (8)", active: false, voice: true },
  { name: "Gaming Lounge (4)", active: false, voice: true },
];

export function HeroShowcase() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-200, 200], [5, -5]), {
    stiffness: 150,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(mouseX, [-250, 250], [-6, 6]), {
    stiffness: 150,
    damping: 20,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - (rect.left + rect.width / 2));
    mouseY.set(e.clientY - (rect.top + rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[660px] mx-auto pt-8 pb-10 sm:py-10 px-1 sm:px-4 select-none [perspective:1200px]"
    >
      {/* Ambient Radial Aura Behind Mockup */}
      <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#ff2e55]/25 via-[#5865f2]/25 to-fuchsia-500/20 blur-3xl pointer-events-none" />

      {/* 3D Parallax Container */}
      <motion.div
        style={{ rotateX, rotateY }}
        className="relative [transform-style:preserve-3d]"
      >
        {/* Floating Anti-Gravity Props */}
        {/* Top-Left Headphones */}
        <motion.div
          animate={{ y: [0, -12, 0], rotate: [-10, -4, -10] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          className="hidden sm:flex absolute -top-6 left-6 z-20 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff2e55]/30 to-[#5865f2]/30 backdrop-blur-md border border-white/15 items-center justify-center shadow-[0_12px_30px_rgba(255,46,85,0.3)]"
        >
          <Headphones className="w-7 h-7 text-[#ff5c7c]" />
        </motion.div>

        {/* Music Notes */}
        <motion.div
          animate={{ y: [0, -10, 0], rotate: [8, 16, 8] }}
          transition={{ duration: 3.9, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          className="hidden sm:flex absolute -top-5 left-28 z-20 w-9 h-9 rounded-xl bg-[#ff2e55]/20 border border-[#ff2e55]/30 items-center justify-center text-[#ff6b86]"
        >
          <Music className="w-4 h-4" />
        </motion.div>

        {/* Floating Chat Bubbles */}
        <motion.div
          animate={{ y: [0, -14, 0], rotate: [-3, 3, -3] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
          className="hidden sm:flex flex-col gap-1.5 absolute -top-9 right-32 z-20"
        >
          <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ff2e55] to-rose-500 shadow-lg flex items-center gap-1.5">
            <span className="w-6 h-1 rounded-full bg-white/80" />
            <span className="w-2 h-1 rounded-full bg-white/60" />
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#2b2d31]/90 border border-white/15 shadow-lg ml-3 flex items-center gap-1.5">
            <span className="w-7 h-1 rounded-full bg-white/60" />
          </div>
        </motion.div>

        {/* Mascot Logo Peeking Over Top-Right Corner */}
        <motion.div
          animate={{ y: [0, -9, 0], rotate: [-4, 4, -4] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
          className="absolute -top-8 right-4 sm:right-10 z-30 flex items-center justify-center"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-[#ff2e55]/45 blur-xl" />
            <img
              src="/logo.png"
              alt="UniConnect Mascot"
              className="relative w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-[0_12px_24px_rgba(255,46,85,0.5)]"
            />
          </div>
        </motion.div>

        {/* Bottom-Left Headphones + Game Controller */}
        <motion.div
          animate={{ y: [0, 10, 0], rotate: [12, 6, 12] }}
          transition={{ duration: 5.4, repeat: Infinity, ease: "easeInOut", delay: 0.9 }}
          className="hidden sm:flex absolute -bottom-7 left-2 z-20 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#5865f2]/30 to-[#ff2e55]/25 backdrop-blur-md border border-white/15 items-center justify-center shadow-xl"
        >
          <Headphones className="w-6 h-6 text-indigo-300" />
        </motion.div>

        <motion.div
          animate={{ y: [0, -11, 0], rotate: [-8, -2, -8] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 1.1 }}
          className="hidden sm:flex absolute -bottom-9 left-20 z-20 w-14 h-11 rounded-2xl bg-[#2b2d31]/90 backdrop-blur-md border border-white/15 items-center justify-center shadow-xl"
        >
          <Gamepad2 className="w-7 h-7 text-indigo-300" />
        </motion.div>

        {/* Coffee Mug */}
        <motion.div
          animate={{ y: [0, -8, 0], rotate: [6, -4, 6] }}
          transition={{ duration: 4.9, repeat: Infinity, ease: "easeInOut", delay: 0.7 }}
          className="hidden sm:flex absolute -bottom-8 right-48 z-20 w-11 h-11 rounded-2xl bg-amber-500/20 backdrop-blur-md border border-amber-300/25 items-center justify-center shadow-xl"
        >
          <Coffee className="w-5 h-5 text-amber-200" />
        </motion.div>

        {/* Laptop Prop */}
        <motion.div
          animate={{ y: [0, 9, 0], rotate: [-10, -4, -10] }}
          transition={{ duration: 5.1, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
          className="hidden md:flex absolute bottom-8 -right-4 z-10 w-12 h-12 rounded-2xl bg-[#5865f2]/25 backdrop-blur-md border border-white/15 items-center justify-center shadow-xl"
        >
          <Laptop className="w-6 h-6 text-indigo-200" />
        </motion.div>

        {/* DESKTOP APP WINDOW MOCKUP */}
        <div className="relative z-10 rounded-2xl overflow-hidden bg-[#121214] border border-white/15 shadow-[0_28px_80px_rgba(0,0,0,0.7)]">
          {/* Window Top Bar */}
          <div className="h-7 px-3 bg-[#0c0c0e] border-b border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
            </div>
            <span className="text-[10px] text-[#7c7f87] font-medium">UniConnect — Campus Hub</span>
            <div className="w-10" />
          </div>

          <div className="flex h-[320px] sm:h-[360px]">
            {/* Server Rail */}
            <div className="w-12 sm:w-14 shrink-0 bg-[#121214] py-2.5 flex flex-col items-center gap-2 border-r border-white/[0.06]">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1c1d20] flex items-center justify-center text-[#b5bac1] text-[10px] font-bold">
                DM
              </div>
              <div className="w-6 h-[1px] bg-white/10 rounded-full" />
              <div className="relative flex items-center justify-center w-full">
                <span className="absolute left-0 w-1 h-6 rounded-r-full bg-white" />
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff2e55]/25 to-[#5865f2]/35 border border-[#ff2e55]/40 p-0.5 flex items-center justify-center shadow-[0_0_14px_rgba(255,46,85,0.45)]">
                  <img src="/logo.png" alt="UniConnect Space" className="w-full h-full object-contain" />
                </div>
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1c1d20] flex items-center justify-center text-xs font-bold text-indigo-300">
                CS
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#5865f2]/25 flex items-center justify-center text-indigo-200">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-fuchsia-500/20 flex items-center justify-center text-fuchsia-200">
                <Music className="w-4 h-4" />
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1c1d20] flex items-center justify-center text-[#23a55a]">
                <Plus className="w-4 h-4" />
              </div>
            </div>

            {/* Channels Sidebar */}
            <div className="w-36 sm:w-44 shrink-0 bg-[#121214] flex flex-col border-r border-white/[0.06]">
              <div className="h-9 px-3 border-b border-white/[0.06] flex items-center justify-between text-xs font-bold text-white">
                <span className="truncate">UniConnect</span>
                <span className="text-[10px] text-[#7c7f87]">▾</span>
              </div>

              <div className="flex-1 px-1.5 py-2 space-y-0.5 overflow-hidden">
                {DESKTOP_CHANNELS.map((ch) => (
                  <div
                    key={ch.name}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] truncate ${
                      ch.active
                        ? "bg-[#26272c] text-white font-medium"
                        : "text-[#7c7f87]"
                    }`}
                  >
                    {ch.voice ? (
                      <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#7c7f87]" />
                    ) : (
                      <Hash className="w-3.5 h-3.5 shrink-0 text-[#7c7f87]" />
                    )}
                    <span className="truncate">{ch.name}</span>
                  </div>
                ))}
              </div>

              {/* Floating User Status Card */}
              <div className="p-1.5">
                <div className="h-9 px-2 rounded-lg bg-[#1c1d20] border border-white/[0.06] flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-[9px] font-bold text-white">
                        A
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#23a55a] border border-[#1c1d20]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-white truncate">Alex</p>
                      <p className="text-[8px] text-[#7c7f87] truncate">Online</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[#b5bac1]">
                    <Mic className="w-3 h-3" />
                    <Headphones className="w-3 h-3" />
                    <Settings className="w-3 h-3" />
                  </div>
                </div>
              </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 min-w-0 bg-[#1a1a1e] flex flex-col">
              <div className="h-9 px-3 border-b border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Hash className="w-3.5 h-3.5 text-[#7c7f87]" />
                  <span>general-chat</span>
                </div>
                <div className="flex items-center gap-2 text-[#b5bac1]">
                  <Bell className="w-3.5 h-3.5" />
                  <Pin className="w-3.5 h-3.5" />
                  <Users className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="flex-1 px-3 py-2.5 space-y-2.5 overflow-hidden text-left">
                {/* Message 1 */}
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5">
                    A
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-amber-300">Alex</p>
                    <p className="text-[11px] text-[#dbdee1] leading-snug">
                      Anyone in Study Hall right now?
                    </p>
                  </div>
                </div>

                {/* Message 2 */}
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5">
                    M
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-rose-300">Maya</p>
                    <p className="text-[11px] text-[#dbdee1] leading-snug">
                      Yeah, working on the calculus project!
                    </p>

                    {/* Join Voice Card */}
                    <div className="mt-1.5 w-44 sm:w-48 rounded-xl bg-[#121214] border border-white/[0.08] p-2">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-white mb-1.5">
                        <span>Join voice</span>
                        <X className="w-3 h-3 text-[#7c7f87]" />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex -space-x-1.5">
                          <span className="w-5 h-5 rounded-full bg-amber-500 border border-[#121214] text-[9px] flex items-center justify-center text-white font-bold">
                            A
                          </span>
                          <span className="w-5 h-5 rounded-full bg-rose-500 border border-[#121214] text-[9px] flex items-center justify-center text-white font-bold">
                            M
                          </span>
                          <span className="w-5 h-5 rounded-full bg-indigo-500 border border-[#121214] text-[9px] flex items-center justify-center text-white font-bold">
                            S
                          </span>
                          <span className="w-5 h-5 rounded-full bg-emerald-500 border border-[#121214] text-[9px] flex items-center justify-center text-white font-bold">
                            L
                          </span>
                        </div>
                        <span className="w-6 h-6 rounded-full bg-[#23a55a] flex items-center justify-center text-white">
                          <PhoneCall className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Message 3 */}
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#5865f2] flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5">
                    S
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-indigo-300">Sam</p>
                    <p className="text-[11px] text-[#dbdee1] leading-snug">
                      Club meeting tonight at 6 PM in{" "}
                      <span className="text-indigo-300 bg-[#5865f2]/20 px-1 rounded">
                        #campus-clubs
                      </span>
                    </p>
                  </div>
                </div>

                {/* Message 4 */}
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5">
                    L
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-emerald-300">Lucas</p>
                    <p className="text-[11px] text-[#dbdee1] leading-snug">Count me in!</p>
                  </div>
                </div>
              </div>

              {/* Message Composer Bar */}
              <div className="px-3 pb-2.5 pt-1">
                <div className="h-7 rounded-lg bg-[#222327] border border-white/[0.06] px-2.5 flex items-center justify-between text-[10px] text-[#7c7f87]">
                  <span className="flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Message #general-chat
                  </span>
                  <Smile className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* OVERLAPPING MOBILE PHONE MOCKUP */}
        <motion.div
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
          className="relative sm:absolute -mt-12 ml-auto mr-2 sm:mt-0 sm:-bottom-8 sm:-right-3 z-30 w-[172px] sm:w-[186px] rounded-[26px] bg-[#141519] border-[3px] border-white/20 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.8)] rotate-[3deg]"
        >
          {/* Phone Notch */}
          <div className="w-12 h-2.5 bg-black rounded-full mx-auto mb-1.5" />

          {/* Phone Screen */}
          <div className="rounded-2xl bg-[#2b2d31] overflow-hidden border border-white/5">
            <div className="px-2.5 py-2 bg-[#1e1f22] flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-1.5">
                <img src="/logo.png" alt="UniConnect Mobile" className="w-4 h-4 object-contain" />
                <span className="text-[10px] font-bold text-white">UniConnect</span>
              </div>
              <PhoneCall className="w-3 h-3 text-[#23a55a]" />
            </div>

            <div className="p-2 space-y-2 text-left">
              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-amber-500 text-[8px] font-bold text-white flex items-center justify-center shrink-0 mt-0.5">
                  A
                </span>
                <div>
                  <p className="text-[9px] font-semibold text-amber-300">Alex</p>
                  <p className="text-[9px] text-[#dbdee1] leading-tight">
                    Anyone in Study Hall right now?
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-rose-500 text-[8px] font-bold text-white flex items-center justify-center shrink-0 mt-0.5">
                  M
                </span>
                <div className="flex-1">
                  <p className="text-[9px] font-semibold text-rose-300">Maya</p>
                  <p className="text-[9px] text-[#dbdee1] leading-tight">
                    Working on the calculus project!
                  </p>
                  <div className="mt-1 rounded-lg bg-[#1e1f22] px-1.5 py-1 flex items-center justify-between">
                    <span className="text-[8px] font-semibold text-white">Join voice</span>
                    <span className="w-3.5 h-3.5 rounded-full bg-[#23a55a] flex items-center justify-center">
                      <PhoneCall className="w-2 h-2 text-white" />
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-1.5">
                <span className="w-4 h-4 rounded-full bg-[#5865f2] text-[8px] font-bold text-white flex items-center justify-center shrink-0 mt-0.5">
                  S
                </span>
                <div>
                  <p className="text-[9px] font-semibold text-indigo-300">Sam</p>
                  <p className="text-[9px] text-[#dbdee1] leading-tight">
                    Club meeting at 6 PM!
                  </p>
                </div>
              </div>

              <div className="h-5 rounded-full bg-[#383a40] px-2 flex items-center text-[8px] text-[#949ba4]">
                + Message
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
