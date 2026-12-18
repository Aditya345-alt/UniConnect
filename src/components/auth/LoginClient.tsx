"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Lock, Mail, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { GoogleAuthButton } from "./GoogleAuthButton";

interface LoginClientProps {
  isGoogleAuthEnabled: boolean;
}

function LoginForm({ isGoogleAuthEnabled }: LoginClientProps) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/channels";
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(user.onboardingComplete ? callbackUrl : "/onboarding");
    }
  }, [authLoading, user, router, callbackUrl]);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        identifier: identifier.trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email/roll number or password.");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Sign in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#121214] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1c1d20] border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="UniConnect Logo"
            className="w-14 h-14 object-contain mx-auto drop-shadow-[0_0_16px_rgba(255,46,85,0.45)]"
          />
          <h1 className="text-2xl font-bold text-[#f2f3f5]">Welcome to UniConnect</h1>
          <p className="text-xs text-[#949ba4]">
            Sign in with your campus account or Google
          </p>
        </div>

        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
            {error}
          </div>
        )}

        <GoogleAuthButton
          callbackUrl={callbackUrl}
          initialEnabled={isGoogleAuthEnabled}
          onError={setError}
        />

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[11px] uppercase tracking-wider text-[#949ba4] font-semibold">
            or email & password
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
              Email or Roll Number
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#949ba4] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@university.edu or CS2024001"
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 pl-9 pr-3 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#949ba4] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-[#1e1f22] border border-white/10 pl-9 pr-3 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-sm font-semibold transition"
          >
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[#949ba4]">
          Need an account?{" "}
          <Link
            href={
              callbackUrl !== "/channels"
                ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`
                : "/register"
            }
            className="text-[#5865f2] hover:underline font-semibold"
          >
            Create Campus Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function LoginClient({ isGoogleAuthEnabled }: LoginClientProps) {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#1e1f22]" />}>
      <LoginForm isGoogleAuthEnabled={isGoogleAuthEnabled} />
    </Suspense>
  );
}
