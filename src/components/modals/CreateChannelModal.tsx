"use client";

import React, { useState } from "react";
import { Hash, Volume2, Megaphone } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { apiFetch } from "@/lib/api";
import { Channel, ChannelType, UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface CreateChannelModalProps {
  open: boolean;
  spaceId: string;
  userRole: UserRole;
  onClose: () => void;
  onChannelCreated: (channel: Channel) => void;
}

export function CreateChannelModal({
  open,
  spaceId,
  userRole,
  onClose,
  onChannelCreated,
}: CreateChannelModalProps) {
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("Course Channels");
  const [type, setType] = useState<ChannelType>("TEXT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCreateNotice = userRole === "FACULTY" || userRole === "ADMIN";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ channel: Channel }>(`/api/spaces/${spaceId}/channels`, {
        method: "POST",
        body: JSON.stringify({ name, topic, category, type }),
      });
      onChannelCreated(res.channel);
      setName("");
      setTopic("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create channel");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Create Channel"
      subtitle="Add a text channel, voice lounge, or notice board"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-2">
            Channel Type
          </label>
          <div className="grid grid-cols-1 gap-2">
            {[
              {
                value: "TEXT" as ChannelType,
                label: "Text Channel",
                desc: "Course discussions, polls, and notes",
                icon: Hash,
                disabled: false,
              },
              {
                value: "VOICE" as ChannelType,
                label: "Voice Study Lounge",
                desc: "Audio, video & screen sharing",
                icon: Volume2,
                disabled: false,
              },
              {
                value: "NOTICE" as ChannelType,
                label: "Verified Notice Board",
                desc: "Read-only for students (Faculty/Admin only)",
                icon: Megaphone,
                disabled: !canCreateNotice,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => setType(item.value)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border text-left transition",
                    type === item.value
                      ? "bg-[#5865f2]/15 border-[#5865f2] text-[#f2f3f5]"
                      : "bg-[#1e1f22] border-white/5 text-[#b5bac1] hover:bg-[#35373c]",
                    item.disabled && "opacity-40 cursor-not-allowed"
                  )}
                >
                  <Icon className="w-5 h-5 shrink-0 text-[#5865f2]" />
                  <div>
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-[11px] text-[#949ba4]">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
            Channel Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={type === "VOICE" ? "Study Room 2" : "cs305-compilers"}
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
            Category
          </label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] focus:outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
            Topic (optional)
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Describe what this channel is for"
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#b5bac1] hover:bg-[#35373c]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-xs font-semibold"
          >
            {loading ? "Creating..." : "Create Channel"}
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
}

