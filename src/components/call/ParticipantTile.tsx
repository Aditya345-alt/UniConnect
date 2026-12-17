"use client";

import React, { useEffect, useRef } from "react";
import { MicOff, HeadphoneOff, MonitorUp, Pin, PinOff } from "lucide-react";
import { CallParticipantTileData } from "@/contexts/CallContext";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface ParticipantTileProps {
  tile: CallParticipantTileData;
  isDeafened: boolean;
  isSpotlighted: boolean;
  onToggleSpotlight: () => void;
  compact?: boolean;
}

export function ParticipantTile({
  tile,
  isDeafened,
  isSpotlighted,
  onToggleSpotlight,
  compact = false,
}: ParticipantTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasVideoTrack =
    Boolean(tile.stream?.getVideoTracks().some((t) => t.enabled)) &&
    (tile.isCameraOn || tile.isScreenSharing);

  useEffect(() => {
    if (videoRef.current && tile.stream && hasVideoTrack) {
      videoRef.current.srcObject = tile.stream;
    }
  }, [tile.stream, hasVideoTrack]);

  useEffect(() => {
    if (audioRef.current && tile.stream && !tile.isLocal) {
      audioRef.current.srcObject = tile.stream;
      audioRef.current.muted = isDeafened;
    }
  }, [tile.stream, tile.isLocal, isDeafened]);

  return (
    <div
      onClick={onToggleSpotlight}
      className={cn(
        "group relative rounded-2xl overflow-hidden bg-[#1e1f22] border transition-all cursor-pointer select-none flex items-center justify-center",
        tile.isSpeaking
          ? "border-[#23a55a] ring-2 ring-[#23a55a]/60 shadow-[0_0_24px_rgba(35,165,90,0.25)]"
          : "border-white/10 hover:border-white/25",
        compact ? "min-h-[110px] aspect-video" : "min-h-[180px] h-full w-full"
      )}
    >
      {/* Hidden audio element for remote participants */}
      {!tile.isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {hasVideoTrack ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={tile.isLocal || isDeafened}
          className={cn(
            "w-full h-full object-cover",
            tile.isLocal && !tile.isScreenSharing && "scale-x-[-1]"
          )}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 p-4">
          <div className="relative">
            {tile.isSpeaking && (
              <span className="absolute inset-0 rounded-full border-2 border-[#23a55a] animate-pulse-ring" />
            )}
            <Avatar
              name={tile.name}
              avatarUrl={tile.avatarUrl}
              size={compact ? "md" : "xl"}
            />
          </div>
        </div>
      )}

      {/* Top right Pin/Spotlight indicator */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSpotlight();
        }}
        title={isSpotlighted ? "Unpin Spotlight" : "Spotlight Participant"}
        className={cn(
          "absolute top-2.5 right-2.5 p-1.5 rounded-lg glass-panel text-xs transition",
          isSpotlighted
            ? "opacity-100 text-[#5865f2]"
            : "opacity-0 group-hover:opacity-100 text-[#f2f3f5]"
        )}
      >
        {isSpotlighted ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
      </button>

      {/* Screen sharing badge */}
      {tile.isScreenSharing && (
        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-semibold">
          <MonitorUp className="w-3 h-3" /> Screen
        </div>
      )}

      {/* Bottom overlay name & mic status */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg glass-panel max-w-[75%]">
          <span className="text-xs font-medium text-[#f2f3f5] truncate">
            {tile.name} {tile.isLocal ? "(You)" : ""}
          </span>
          <RoleBadge role={tile.role as UserRole} compact />
        </div>

        <div className="flex items-center gap-1">
          {tile.isMuted && (
            <span className="p-1.5 rounded-full bg-[#f23f43]/90 text-white" title="Muted">
              <MicOff className="w-3 h-3" />
            </span>
          )}
          {tile.isDeafened && (
            <span className="p-1.5 rounded-full bg-[#f23f43]/90 text-white" title="Deafened">
              <HeadphoneOff className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

