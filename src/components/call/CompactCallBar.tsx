"use client";

import React from "react";
import { Maximize2, Mic, MicOff, PhoneOff, Radio } from "lucide-react";
import { useCall } from "@/contexts/CallContext";
import { formatDuration } from "@/lib/utils";

export function CompactCallBar() {
  const {
    activeCall,
    isMinimized,
    callDuration,
    isMuted,
    toggleMute,
    setIsMinimized,
    hangUp,
  } = useCall();

  if (!activeCall || !isMinimized) return null;

  return (
    <div className="mx-3 mt-2 px-3.5 py-2 rounded-xl glass-panel flex items-center justify-between gap-3 shadow-lg border border-[#23a55a]/30">
      <div
        onClick={() => setIsMinimized(false)}
        className="flex items-center gap-2.5 min-w-0 cursor-pointer"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-[#23a55a] animate-pulse shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#23a55a]">
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{activeCall.title}</span>
          </div>
          <p className="text-[11px] text-[#949ba4]">
            {activeCall.status === "ringing"
              ? "Calling..."
              : `Connected • ${formatDuration(callDuration)}`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleMute}
          className="p-2 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-medium"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Open Stage</span>
        </button>
        <button
          type="button"
          onClick={hangUp}
          className="p-2 rounded-lg bg-[#f23f43] hover:bg-rose-600 text-white"
          title="Hang Up"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

