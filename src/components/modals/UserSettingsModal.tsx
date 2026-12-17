"use client";

import React, { useState } from "react";
import { LogOut, Upload, Check } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { useAuth } from "@/contexts/AuthContext";
import { uploadFile } from "@/lib/api";
import { UserStatus } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { cn, STATUS_META } from "@/lib/utils";

interface UserSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function UserSettingsModal({ open, onClose }: UserSettingsModalProps) {
  const { user, updateMyProfile, logout } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [semester, setSemester] = useState(user?.semester ? String(user.semester) : "");
  const [status, setStatus] = useState<UserStatus>(user?.status || "ONLINE");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  React.useEffect(() => {
    if (user && open) {
      setName(user.name);
      setBio(user.bio || "");
      setDepartment(user.department || "");
      setSemester(user.semester ? String(user.semester) : "");
      setStatus(user.status);
      setAvatarUrl(user.avatarUrl);
    }
  }, [user, open]);

  if (!user) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      setAvatarUrl(uploaded.url);
    } catch {
      // Ignore error
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile({
        name: name.trim(),
        bio: bio.trim(),
        department: department.trim(),
        semester: semester ? parseInt(semester, 10) : null,
        avatarUrl,
        status,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Campus Profile & Settings"
      subtitle={user.email}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center gap-4 bg-[#1e1f22] p-3.5 rounded-xl border border-white/5">
          <Avatar name={name || user.name} avatarUrl={avatarUrl} status={status} size="lg" showStatus />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-[#f2f3f5] truncate">{user.name}</span>
              <RoleBadge role={user.role} compact />
            </div>
            <p className="text-xs text-[#949ba4] mt-0.5">{user.rollNumber || "Campus Verified"}</p>
            <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#5865f2] hover:text-indigo-400 cursor-pointer font-medium">
              <Upload className="w-3.5 h-3.5" /> Change Avatar
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
            Presence Status
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(["ONLINE", "IDLE", "DND", "OFFLINE"] as UserStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-medium transition",
                  status === s
                    ? "bg-[#5865f2]/20 border-[#5865f2] text-white"
                    : "bg-[#1e1f22] border-white/5 text-[#b5bac1] hover:bg-[#35373c]"
                )}
              >
                <span className={cn("w-2.5 h-2.5 rounded-full", STATUS_META[s].colorClass)} />
                <span className="truncate">{STATUS_META[s].label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Department
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
            Semester (optional)
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            placeholder="e.g. 6"
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
            Bio
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell classmates about your courses, skills, or office hours..."
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={async () => {
              await logout();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Log Out
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold transition"
          >
            {savedToast ? (
              <>
                <Check className="w-3.5 h-3.5" /> Saved
              </>
            ) : saving ? (
              "Saving..."
            ) : (
              "Save Changes"
            )}
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
}

