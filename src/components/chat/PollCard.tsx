"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { BarChart2, CheckCircle2 } from "lucide-react";
import { Poll } from "@/types";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PollCardProps {
  poll: Poll;
  currentUserId: string;
}

export function PollCard({ poll, currentUserId }: PollCardProps) {
  const [votingOptionId, setVotingOptionId] = useState<string | null>(null);

  const handleVote = async (optionId: string) => {
    setVotingOptionId(optionId);
    try {
      await apiFetch(`/api/polls/${poll.id}/vote`, {
        method: "POST",
        body: JSON.stringify({ optionId }),
      });
    } catch {
      // Ignore error
    } finally {
      setVotingOptionId(null);
    }
  };

  return (
    <div className="mt-2 max-w-md rounded-xl bg-[#121214] border border-white/[0.08] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-[#5865f2] shrink-0" />
          <h4 className="text-sm font-semibold text-[#f2f3f5]">{poll.question}</h4>
        </div>
        {poll.allowMultiple && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#383a40] text-[#b5bac1] shrink-0">
            Multi-select
          </span>
        )}
      </div>

      <div className="space-y-2">
        {poll.options.map((opt) => {
          const votedByMe = opt.voterIds.includes(currentUserId);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={votingOptionId !== null}
              onClick={() => handleVote(opt.id)}
              className={cn(
                "relative w-full text-left rounded-lg overflow-hidden border px-3 py-2 transition",
                votedByMe
                  ? "border-[#5865f2] bg-[#5865f2]/10"
                  : "border-white/10 bg-[#1e1f22]/80 hover:border-white/25"
              )}
            >
              <motion.div
                initial={false}
                animate={{ width: `${opt.percentage}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className={cn(
                  "absolute inset-y-0 left-0 pointer-events-none",
                  votedByMe ? "bg-[#5865f2]/30" : "bg-white/5"
                )}
              />
              <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-[#f2f3f5]">
                  {votedByMe && <CheckCircle2 className="w-3.5 h-3.5 text-[#5865f2] shrink-0" />}
                  {opt.text}
                </span>
                <span className="text-[#b5bac1] font-semibold shrink-0">
                  {opt.percentage}% ({opt.count})
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="text-[11px] text-[#949ba4]">
        {poll.totalVoters} {poll.totalVoters === 1 ? "student" : "students"} voted •{" "}
        {poll.totalVotes} total {poll.totalVotes === 1 ? "vote" : "votes"}
      </div>
    </div>
  );
}

