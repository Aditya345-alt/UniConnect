"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Upload, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, uploadFile } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { User } from "@/types";

const DEPARTMENTS = [
  "CSE — Computer Science & Engineering",
  "ECE — Electronics & Communication",
  "ME — Mechanical Engineering",
  "IT — Information Technology",
  "CE — Civil Engineering",
  "AI & Data Science",
  "Other",
];

function OnboardingForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/channels";
  const { user, loading, refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [customDepartment, setCustomDepartment] = useState("");
  const [semester, setSemester] = useState("1");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
      return;
    }
    if (user) {
      if (user.onboardingComplete) {
        router.replace(callbackUrl);
        return;
      }
      setName(user.name || "");
      setAvatarUrl(user.avatarUrl || null);
      if (user.rollNumber) setRollNumber(user.rollNumber);
      if (user.semester) setSemester(String(user.semester));
      if (user.bio) setBio(user.bio);
    }
  }, [loading, user, router, callbackUrl]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadFile(file);
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Avatar upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const chosenDept =
      department === "Other" ? customDepartment.trim() : department;

    if (chosenDept.length < 2) {
      setError("Please specify your department or branch.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<{ user: User }>("/api/users/me/onboarding", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          rollNumber: rollNumber.trim().toUpperCase(),
          department: chosenDept,
          semester: parseInt(semester, 10) || 1,
          bio: bio.trim(),
          avatarUrl,
        }),
      });
      await refreshUser();
      router.replace(callbackUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete onboarding");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-[100dvh] bg-[#1e1f22] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#5865f2] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#121214] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#1c1d20] border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="UniConnect Logo"
              className="w-10 h-10 object-contain shrink-0 drop-shadow-[0_0_12px_rgba(255,46,85,0.45)]"
            />
            <div>
              <h1 className="text-lg font-bold text-[#f2f3f5]">Complete Your Campus Profile</h1>
              <p className="text-xs text-[#949ba4]">Required before entering UniConnect spaces</p>
            </div>
          </div>
          <RoleBadge role={user.role} />
        </div>

        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar Upload */}
          <div className="flex items-center gap-4 bg-[#1e1f22] p-3.5 rounded-xl border border-white/5">
            <Avatar name={name || user.name} avatarUrl={avatarUrl} size="lg" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#f2f3f5] truncate">{user.email}</p>
              <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#5865f2] hover:text-indigo-400 cursor-pointer font-semibold">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Uploading..." : "Upload Profile Picture (optional)"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
                College Roll Number *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. CS2025014"
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
                Department / Branch *
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
                Semester / Year *
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s} (Year {Math.ceil(s / 2)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {department === "Other" && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
                Specify Department *
              </label>
              <input
                type="text"
                required
                value={customDepartment}
                onChange={(e) => setCustomDepartment(e.target.value)}
                placeholder="e.g. Biotechnology"
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Short Bio (optional)
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Clubs, interests, coursework..."
              className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-sm font-semibold transition"
          >
            {submitting ? "Saving Profile..." : "Enter UniConnect"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#1e1f22]" />}>
      <OnboardingForm />
    </Suspense>
  );
}
