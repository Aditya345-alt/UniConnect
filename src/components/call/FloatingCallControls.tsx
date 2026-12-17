"use client";

import React from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Headphones,
  HeadphoneOff,
  MessageSquare,
  Minimize2,
  PhoneOff,
} from "lucide-react";
import { useCall } from "@/contexts/CallContext";
import { cn } from "@/lib/utils";

export function FloatingCallControls() {
  const {
    isMuted,
    isDeafened,
    isCameraOn,
    isScreenSharing,
    isSplitChatOpen,
    toggleMute,
    toggleDeafen,
    toggleCamera,
    toggleScreenShare,
    setIsSplitChatOpen,
    setIsMinimized,
    hangUp,
  } = useCall();

  return (
    <div className="flex items-center justify-center px-3 pb-3 pt-1">
      <div className="glass-panel rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-center">
        <button
          type="button"
          onClick={toggleMute}
          title={isMuted ? "Unmute Mic" : "Mute Mic"}
          className={cn(
            "p-2.5 sm:p-3 rounded-xl transition",
            isMuted
              ? "bg-white text-[#1e1f22] hover:bg-zinc-200"
              : "bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          )}
        >
          {isMuted ? <MicOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          title={isCameraOn ? "Turn Off Camera" : "Turn On Camera"}
          className={cn(
            "p-2.5 sm:p-3 rounded-xl transition",
            isCameraOn
              ? "bg-[#5865f2] text-white hover:bg-[#4752c4]"
              : "bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          )}
        >
          {isCameraOn ? <Video className="w-4 h-4 sm:w-5 sm:h-5" /> : <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>

        <button
          type="button"
          onClick={toggleScreenShare}
          title={isScreenSharing ? "Stop Screen Share" : "Share Screen"}
          className={cn(
            "p-2.5 sm:p-3 rounded-xl transition",
            isScreenSharing
              ? "bg-[#23a55a] text-white hover:bg-emerald-600"
              : "bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          )}
        >
          <MonitorUp className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={toggleDeafen}
          title={isDeafened ? "Undeafen" : "Deafen"}
          className={cn(
            "p-2.5 sm:p-3 rounded-xl transition",
            isDeafened
              ? "bg-white text-[#1e1f22] hover:bg-zinc-200"
              : "bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          )}
        >
          {isDeafened ? (
            <HeadphoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
          ) : (
            <Headphones className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </button>

        <div className="w-px h-6 bg-white/10 mx-0.5 hidden sm:block" />

        <button
          type="button"
          onClick={() => setIsSplitChatOpen(!isSplitChatOpen)}
          title="In-Call Split Chat"
          className={cn(
            "p-2.5 sm:p-3 rounded-xl transition",
            isSplitChatOpen
              ? "bg-[#5865f2] text-white"
              : "bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          )}
        >
          <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={() => setIsMinimized(true)}
          title="Minimize Call (Browse Channels)"
          className="p-2.5 sm:p-3 rounded-xl bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5] transition"
        >
          <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={hangUp}
          title="Hang Up"
          className="p-2.5 sm:px-4 sm:py-3 rounded-xl bg-[#f23f43] hover:bg-rose-600 text-white transition inline-flex items-center gap-1.5 font-semibold text-xs"
        >
          <PhoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </div>
  );
}

