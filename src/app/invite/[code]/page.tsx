"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Compass, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { Space } from "@/types";

export default function InviteJoinPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;

    const code = params.code;
    const targetUrl = `/invite/${encodeURIComponent(code)}`;

    if (!user) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(targetUrl)}`);
      return;
    }

    if (!user.onboardingComplete) {
      router.replace(`/onboarding?callbackUrl=${encodeURIComponent(targetUrl)}`);
      return;
    }

    apiFetch<{ space: Space }>("/api/spaces/join", {
      method: "POST",
      body: JSON.stringify({ inviteCode: code }),
    })
      .then((res) => {
        router.replace(`/channels?spaceId=${encodeURIComponent(res.space.id)}`);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Invalid or expired invite link");
      });
  }, [loading, user, params.code, router]);

  return (
    <div className="min-h-[100dvh] bg-[#1e1f22] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#2b2d31] border border-white/10 rounded-2xl p-6 text-center space-y-3">
        {error ? (
          <>
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h1 className="text-base font-bold text-[#f2f3f5]">Unable to Join Space</h1>
            <p className="text-xs text-[#949ba4]">{error}</p>
            <button
              onClick={() => router.replace("/channels")}
              className="mt-2 px-4 py-2 rounded-lg bg-[#5865f2] text-white text-xs font-semibold"
            >
              Go to UniConnect
            </button>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-[#5865f2]/20 text-[#5865f2] flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <h1 className="text-base font-bold text-[#f2f3f5]">Joining Campus Space...</h1>
            <Loader2 className="w-5 h-5 text-[#5865f2] animate-spin mx-auto" />
          </>
        )}
      </div>
    </div>
  );
}
