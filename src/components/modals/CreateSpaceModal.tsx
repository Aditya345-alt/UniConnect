"use client";

import React, { useEffect, useState } from "react";
import { PlusCircle, Compass, Users, Upload } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { apiFetch, uploadFile } from "@/lib/api";
import { Space } from "@/types";
import { cn } from "@/lib/utils";

interface DiscoverSpaceItem {
  id: string;
  name: string;
  description: string | null;
  memberCount: number;
}

interface CreateSpaceModalProps {
  open: boolean;
  onClose: () => void;
  onSpaceAdded: (space: Space) => void;
}

function extractInviteCode(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/invite\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : trimmed;
}

export function CreateSpaceModal({
  open,
  onClose,
  onSpaceAdded,
}: CreateSpaceModalProps) {
  const [tab, setTab] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [discoverSpaces, setDiscoverSpaces] = useState<DiscoverSpaceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && tab === "join") {
      apiFetch<{ spaces: DiscoverSpaceItem[] }>("/api/spaces/discover")
        .then((res) => setDiscoverSpaces(res.spaces))
        .catch(() => {});
    }
  }, [open, tab]);

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    try {
      const uploaded = await uploadFile(file);
      setIconUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Icon upload failed");
    } finally {
      setUploadingIcon(false);
    }
  };

  const joinByCode = async (rawCode: string) => {
    setError(null);
    setLoading(true);
    try {
      const inviteCode = extractInviteCode(rawCode);
      const res = await apiFetch<{ space: Space }>("/api/spaces/join", {
        method: "POST",
        body: JSON.stringify({ inviteCode }),
      });
      onSpaceAdded(res.space);
      setInviteInput("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join space");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "join") {
      await joinByCode(inviteInput);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ space: Space }>("/api/spaces", {
        method: "POST",
        body: JSON.stringify({ name, description, iconUrl }),
      });
      onSpaceAdded(res.space);
      setName("");
      setDescription("");
      setIconUrl(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create space");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Campus Spaces"
      subtitle="Create a new study community or join with an invite code/link"
    >
      <div className="flex gap-2 p-1 rounded-lg bg-[#1e1f22] mb-4">
        <button
          type="button"
          onClick={() => {
            setTab("create");
            setError(null);
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition",
            tab === "create" ? "bg-[#5865f2] text-white" : "text-[#949ba4] hover:text-[#f2f3f5]"
          )}
        >
          <PlusCircle className="w-3.5 h-3.5" /> Create Space
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("join");
            setError(null);
          }}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition",
            tab === "join" ? "bg-[#5865f2] text-white" : "text-[#949ba4] hover:text-[#f2f3f5]"
          )}
        >
          <Compass className="w-3.5 h-3.5" /> Join Space
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {tab === "create" ? (
          <>
            <div className="flex items-center gap-4 bg-[#1e1f22] p-3 rounded-xl border border-white/5">
              <div className="w-12 h-12 rounded-2xl bg-[#313338] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                {iconUrl ? (
                  <img src={iconUrl} alt="Space icon" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-[#949ba4]">
                    {name ? name.slice(0, 2).toUpperCase() : "UC"}
                  </span>
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#5865f2] hover:text-indigo-400 cursor-pointer font-semibold">
                <Upload className="w-3.5 h-3.5" />
                {uploadingIcon ? "Uploading..." : "Upload Space Icon (optional)"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleIconUpload}
                  disabled={uploadingIcon}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
                Space Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. CS Department or Robotics Club"
                className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this space for?"
                className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
                Invite Code or Invite Link
              </label>
              <input
                type="text"
                required
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste invite code or link (e.g. .../invite/CS-DEPT-1234)"
                className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
            </div>

            {discoverSpaces.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#949ba4]">
                  Campus Directory (Invite Required)
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {discoverSpaces.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#1e1f22] border border-white/5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#f2f3f5] truncate">{sp.name}</p>
                        <p className="text-[11px] text-[#949ba4] truncate">
                          {sp.description || "Ask a space member for an invite link"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2b2d31] text-[#b5bac1] text-[11px] font-medium shrink-0">
                        <Users className="w-3 h-3" /> {sp.memberCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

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
            disabled={loading || uploadingIcon}
            className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            {loading ? "Saving..." : tab === "create" ? "Create Space" : "Join Space"}
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
}
