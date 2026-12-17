"use client";

import React from "react";
import { AlertTriangle, Volume2, Users, X } from "lucide-react";
import { useCall } from "@/contexts/CallContext";
import { ParticipantTile } from "./ParticipantTile";
import { FloatingCallControls } from "./FloatingCallControls";
import { Avatar } from "@/components/ui/Avatar";
import { formatDuration, cn } from "@/lib/utils";

interface CallStageProps {
  splitChatSlot?: React.ReactNode;
}

export function CallStage({ splitChatSlot }: CallStageProps) {
  const {
    activeCall,
    participants,
    callDuration,
    isDeafened,
    isMinimized,
    isSplitChatOpen,
    spotlightUserId,
    mediaWarning,
    setSpotlightUserId,
    setIsSplitChatOpen,
    clearMediaWarning,
  } = useCall();

  if (!activeCall || isMinimized) return null;

  const spotlightTile = spotlightUserId
    ? participants.find((p) => p.userId === spotlightUserId) || null
    : null;
  const otherTiles = spotlightTile
    ? participants.filter((p) => p.userId !== spotlightTile.userId)
    : participants;

  return (
    <div className="flex-1 flex h-full min-h-0 bg-[#111214] overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#1e1f22]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#23a55a]/20 text-[#23a55a] flex items-center justify-center shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#f2f3f5] truncate">
                {activeCall.title}
              </h2>
              <p className="text-[11px] text-[#949ba4] flex items-center gap-2">
                {activeCall.status === "ringing" ? (
                  <span className="text-amber-300 animate-pulse">Calling...</span>
                ) : (
                  <span className="text-[#23a55a] font-medium">
                    Live • {formatDuration(callDuration)}
                  </span>
                )}
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3 h-3" /> {participants.length}
                </span>
              </p>
            </div>
          </div>

          {spotlightTile && (
            <button
              type="button"
              onClick={() => setSpotlightUserId(null)}
              className="text-xs px-2.5 py-1 rounded-lg bg-[#383a40] hover:bg-[#404249] text-[#f2f3f5]"
            >
              Exit Spotlight
            </button>
          )}
        </div>

        {mediaWarning && (
          <div className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{mediaWarning}</span>
            </div>
            <button onClick={clearMediaWarning} className="p-1 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeCall.mode === "dm" && activeCall.status === "ringing" && activeCall.peer ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="relative">
              <span className="absolute inset-0 rounded-full border-2 border-[#5865f2] animate-pulse-ring" />
              <Avatar
                name={activeCall.peer.name}
                avatarUrl={activeCall.peer.avatarUrl}
                size="xl"
              />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#f2f3f5]">{activeCall.peer.name}</h3>
              <p className="text-sm text-[#949ba4] mt-1 animate-pulse">
                Calling ({activeCall.callType === "video" ? "Video" : "Voice"})...
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-y-auto flex flex-col gap-3">
            {activeCall.mode === "group" && participants.length <= 1 && (
              <div className="text-center text-xs text-[#949ba4] bg-[#1e1f22]/80 border border-white/5 rounded-xl py-2 px-3">
                Waiting for others to join the call...
              </div>
            )}

            {spotlightTile ? (
              <>
                <div className="flex-1 min-h-[260px]">
                  <ParticipantTile
                    tile={spotlightTile}
                    isDeafened={isDeafened}
                    isSpotlighted
                    onToggleSpotlight={() => setSpotlightUserId(null)}
                  />
                </div>
                {otherTiles.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 shrink-0">
                    {otherTiles.map((tile) => (
                      <ParticipantTile
                        key={tile.userId}
                        tile={tile}
                        isDeafened={isDeafened}
                        isSpotlighted={false}
                        compact
                        onToggleSpotlight={() => setSpotlightUserId(tile.userId)}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div
                className={cn(
                  "grid gap-3 h-full content-center",
                  participants.length <= 1
                    ? "grid-cols-1 max-w-2xl mx-auto w-full"
                    : participants.length === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                )}
              >
                {participants.map((tile) => (
                  <ParticipantTile
                    key={tile.userId}
                    tile={tile}
                    isDeafened={isDeafened}
                    isSpotlighted={false}
                    onToggleSpotlight={() => setSpotlightUserId(tile.userId)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <FloatingCallControls />
      </div>

      {isSplitChatOpen && splitChatSlot && (
        <div className="w-full sm:w-80 lg:w-96 border-l border-white/[0.08] bg-[#1a1a1e] flex flex-col min-h-0 absolute inset-0 sm:static z-20">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] bg-[#121214]">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#f2f3f5]">
              In-Call Chat
            </span>
            <button
              onClick={() => setIsSplitChatOpen(false)}
              className="p-1 rounded hover:bg-[#35373c] text-[#949ba4] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 flex flex-col">{splitChatSlot}</div>
        </div>
      )}
    </div>
  );
}
