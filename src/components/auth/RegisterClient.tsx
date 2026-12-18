"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { GoogleAuthButton } from "./GoogleAuthButton";

interface RegisterClientProps {
  isGoogleAuthEnabled: boolean;
}

function RegisterForm({ isGoogleAuthEnabled }: RegisterClientProps) {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/channels";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const regRes = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await regRes.json().catch(() => ({}));
      if (!regRes.ok) {
        setError(data?.error || "Registration failed");
        return;
      }

      const signInRes = await signIn("credentials", {
        identifier: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        setError("Account created, but auto sign-in failed. Please sign in manually.");
        router.push("/login");
        return;
      }

      router.push(
        callbackUrl !== "/channels"
          ? `/onboarding?callbackUrl=${encodeURIComponent(callbackUrl)}`
          : "/onboarding"
      );
      router.refresh();
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#121214] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1c1d20] border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="text-center space-y-1.5">
          <img
            src="/logo.png"
            alt="UniConnect Logo"
            className="w-12 h-12 object-contain mx-auto drop-shadow-[0_0_14px_rgba(255,46,85,0.45)]"
          />
          <h1 className="text-xl font-bold text-[#f2f3f5]">Create your UniConnect account</h1>
          <p className="text-xs text-[#949ba4]">
            Join real campus spaces, study lounges, and live calls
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
            or sign up with email
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kabir Deshmukh"
              className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, include letters & numbers"
              className="w-full rounded-xl bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-sm font-semibold transition"
          >
            {loading ? "Creating Account..." : "Continue to Onboarding"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[#949ba4]">
          Already have an account?{" "}
          <Link
            href={
              callbackUrl !== "/channels"
                ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
                : "/login"
            }
            className="text-[#5865f2] hover:underline font-semibold"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterClient({ isGoogleAuthEnabled }: RegisterClientProps) {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#1e1f22]" />}>
      <RegisterForm isGoogleAuthEnabled={isGoogleAuthEnabled} />
    </Suspense>
  );
}
