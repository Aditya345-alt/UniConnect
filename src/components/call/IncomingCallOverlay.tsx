"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Phone, PhoneOff, Video } from "lucide-react";
import { useCall } from "@/contexts/CallContext";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";

export function IncomingCallOverlay() {
  const { incomingCall, acceptIncomingCall, declineIncomingCall } = useCall();

  return (
    <AnimatePresence>
      {incomingCall && (
        <motion.div
          initial={{ opacity: 0, y: -24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -24, scale: 0.95 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[92vw] max-w-sm glass-panel rounded-2xl p-5 shadow-2xl border border-[#5865f2]/40"
        >
          <div className="flex flex-col items-center text-center gap-3">
            <div className="relative">
              <span className="absolute inset-0 rounded-full border-2 border-[#23a55a] animate-pulse-ring" />
              <Avatar
                name={incomingCall.caller.name}
                avatarUrl={incomingCall.caller.avatarUrl}
                size="xl"
              />
            </div>

            <div>
              <div className="flex items-center justify-center gap-1.5">
                <h3 className="text-base font-bold text-[#f2f3f5]">
                  {incomingCall.caller.name}
                </h3>
                <RoleBadge role={incomingCall.caller.role} compact />
              </div>
              <p className="text-xs text-[#b5bac1] mt-1">
                Incoming {incomingCall.callType === "video" ? "Video" : "Voice"} Call •{" "}
                {incomingCall.caller.department}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 w-full pt-2">
              <button
                type="button"
                onClick={declineIncomingCall}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 px-3 rounded-xl bg-[#f23f43] hover:bg-rose-600 text-white text-xs font-semibold transition"
              >
                <PhoneOff className="w-4 h-4" />
                Decline
              </button>

              <button
                type="button"
                onClick={() => acceptIncomingCall("audio")}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 px-3 rounded-xl bg-[#23a55a] hover:bg-emerald-600 text-white text-xs font-semibold transition"
              >
                <Phone className="w-4 h-4" />
                Voice
              </button>

              <button
                type="button"
                onClick={() => acceptIncomingCall("video")}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 px-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold transition"
              >
                <Video className="w-4 h-4" />
                Video
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

