"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { UniConnectShell } from "@/components/UniConnectShell";

export default function ChannelsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (!user.onboardingComplete) {
      router.replace("/onboarding");
    }
  }, [loading, user, router]);

  if (loading || !user || !user.onboardingComplete) {
    return (
      <div className="h-[100dvh] bg-[#1e1f22] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-[#5865f2] animate-spin" />
        <p className="text-xs text-[#949ba4]">Loading UniConnect campus workspace...</p>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="h-[100dvh] bg-[#1e1f22]" />}>
      <UniConnectShell />
    </Suspense>
  );
}
