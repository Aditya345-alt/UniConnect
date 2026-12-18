"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, User as UserIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";

interface LandingAuthModalProps {
  open: boolean;
  initialTab?: "login" | "register";
  isGoogleAuthEnabled?: boolean;
  onClose: () => void;
}

export function LandingAuthModal({
  open,
  initialTab = "login",
  isGoogleAuthEnabled = false,
  onClose,
}: LandingAuthModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === "login") {
        const res = await signIn("credentials", {
          identifier: identifier.trim(),
          password,
          redirect: false,
        });
        if (res?.error) {
          setError("Invalid email/roll number or password.");
          return;
        }
        onClose();
        router.push("/channels");
        router.refresh();
      } else {
        const regRes = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: identifier.trim(),
            password,
          }),
        });
        const data = await regRes.json().catch(() => ({}));
        if (!regRes.ok) {
          setError(data?.error || "Registration failed.");
          return;
        }

        const signInRes = await signIn("credentials", {
          identifier: identifier.trim().toLowerCase(),
          password,
          redirect: false,
        });
        if (signInRes?.error) {
          setError("Account created! Please sign in.");
          setTab("login");
          return;
        }
        onClose();
        router.push("/onboarding?callbackUrl=/channels");
        router.refresh();
      }
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="relative z-10 w-full max-w-md rounded-3xl bg-[#121324]/95 backdrop-blur-xl border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="absolute top-4 right-4 p-2 rounded-full text-[#949ba4] hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-2 mb-5">
              <img
                src="/logo.png"
                alt="UniConnect Logo"
                className="w-12 h-12 object-contain mx-auto drop-shadow-[0_0_18px_rgba(255,46,85,0.5)]"
              />
              <h2 className="text-xl font-bold text-white">
                {tab === "login" ? "Log in to UniConnect" : "Create your campus account"}
              </h2>
              <p className="text-xs text-[#b5bac1]">
                {tab === "login"
                  ? "Jump straight back into your study halls and clubs"
                  : "Join real students across courses, clubs, and live lounges"}
              </p>
            </div>

            <div className="flex gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10 mb-4">
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setError(null);
                }}
                className={cn(
                  "flex-1 py-2 rounded-lg text-xs font-semibold transition",
                  tab === "login"
                    ? "bg-[#5865f2] text-white shadow"
                    : "text-[#b5bac1] hover:text-white"
                )}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                }}
                className={cn(
                  "flex-1 py-2 rounded-lg text-xs font-semibold transition",
                  tab === "register"
                    ? "bg-[#ff2e55] text-white shadow"
                    : "text-[#b5bac1] hover:text-white"
                )}
              >
                Sign Up
              </button>
            </div>

            {error && (
              <div className="mb-4 text-xs text-rose-200 bg-rose-500/20 border border-rose-500/35 rounded-xl px-3.5 py-2.5">
                {error}
              </div>
            )}

            <GoogleAuthButton
              callbackUrl="/channels"
              initialEnabled={isGoogleAuthEnabled}
              onError={setError}
              className="rounded-full text-[#090b1a] shadow-md"
            />

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[11px] uppercase tracking-wider text-[#949ba4] font-semibold">
                or
              </span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {tab === "register" && (
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#949ba4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl bg-[#090b1a]/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="w-4 h-4 text-[#949ba4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={tab === "register" ? "email" : "text"}
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    tab === "login"
                      ? "Email or College Roll Number"
                      : "Institutional or Personal Email"
                  }
                  className="w-full rounded-xl bg-[#090b1a]/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#949ba4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={tab === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    tab === "register"
                      ? "Password (8+ chars, letters & numbers)"
                      : "Password"
                  }
                  className="w-full rounded-xl bg-[#090b1a]/80 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#ff2e55] hover:bg-[#ff1843] disabled:opacity-50 text-white text-sm font-semibold transition shadow-[0_0_24px_rgba(255,46,85,0.45)]"
              >
                {loading
                  ? "Connecting..."
                  : tab === "login"
                  ? "Sign In & Enter"
                  : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
