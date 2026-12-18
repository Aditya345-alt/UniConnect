"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Download,
  GraduationCap,
  HelpCircle,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { HeroShowcase } from "./HeroShowcase";
import { LandingAuthModal } from "./LandingAuthModal";
import { BeforeInstallPromptEvent, DownloadModal } from "./DownloadModal";

const STARS = [
  { top: "8%", left: "6%", size: 14, delay: 0 },
  { top: "16%", left: "44%", size: 10, delay: 0.7 },
  { top: "11%", left: "68%", size: 16, delay: 1.2 },
  { top: "28%", left: "92%", size: 12, delay: 0.4 },
  { top: "48%", left: "4%", size: 10, delay: 1.5 },
  { top: "64%", left: "49%", size: 12, delay: 0.9 },
  { top: "82%", left: "14%", size: 14, delay: 0.2 },
  { top: "88%", left: "93%", size: 16, delay: 1.1 },
  { top: "36%", left: "53%", size: 8, delay: 1.7 },
];

interface LandingPageProps {
  isGoogleAuthEnabled?: boolean;
}

export function LandingPage({ isGoogleAuthEnabled = false }: LandingPageProps) {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
    const qs = new URLSearchParams(window.location.search);
    if (qs.get("download") === "1") {
      setDownloadModalOpen(true);
    }
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleOpenInBrowser = () => {
    if (!loading && user) {
      router.push(user.onboardingComplete ? "/channels" : "/onboarding");
      return;
    }
    setAuthModalTab("login");
    setAuthModalOpen(true);
  };

  const handleLoginButton = () => {
    if (!loading && user) {
      router.push(user.onboardingComplete ? "/channels" : "/onboarding");
      return;
    }
    setAuthModalTab("login");
    setAuthModalOpen(true);
  };

  const navLinks = [
    { label: "Download", action: () => setDownloadModalOpen(true) },
    { label: "Campus", href: "#campus" },
    { label: "Clubs", href: "#clubs" },
    { label: "Safety", href: "#safety" },
    { label: "Support", href: "#support" },
  ];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-[#090b1a] via-[#0f0d24] to-[#141029] text-white relative overflow-x-clip">
      {/* Layered Cosmic Radial Nebula Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-[#5865f2]/20 blur-[140px]" />
        <div className="absolute top-[18%] right-[-8%] w-[560px] h-[560px] rounded-full bg-[#ff2e55]/20 blur-[150px]" />
        <div className="absolute bottom-[-12%] left-[25%] w-[500px] h-[500px] rounded-full bg-fuchsia-600/15 blur-[150px]" />

        {/* Twinkling 4-point Stars */}
        {STARS.map((star, idx) => (
          <motion.svg
            key={idx}
            viewBox="0 0 24 24"
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.15, 0.85] }}
            transition={{
              duration: 3.2 + (idx % 3),
              repeat: Infinity,
              delay: star.delay,
              ease: "easeInOut",
            }}
            style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
            className="absolute text-white/75"
          >
            <path
              fill="currentColor"
              d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z"
            />
          </motion.svg>
        ))}
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <a href="#" className="flex items-center gap-2.5 group">
          <img
            src="/logo.png"
            alt="UniConnect Logo"
            className="w-10 h-10 object-contain transition-transform duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_16px_rgba(255,46,85,0.65)]"
          />
          <span className="text-xl font-extrabold tracking-tight text-white">
            UniConnect
          </span>
        </a>

        {/* Center Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-white/85">
          {navLinks.map((item) =>
            item.action ? (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="hover:text-white transition"
              >
                {item.label}
              </button>
            ) : (
              <a key={item.label} href={item.href} className="hover:text-white transition">
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleLoginButton}
            className="px-5 py-2 rounded-full bg-white hover:bg-zinc-100 text-black text-sm font-semibold transition shadow-lg hover:shadow-white/20"
          >
            {!loading && user ? "Open App" : "Log In"}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="md:hidden relative z-30 mx-4 mb-4 rounded-2xl bg-[#121324]/95 backdrop-blur-xl border border-white/15 p-4 space-y-2"
          >
            {navLinks.map((item) =>
              item.action ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.action?.();
                  }}
                  className="block w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 text-sm font-semibold"
                >
                  {item.label}
                </button>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-xl hover:bg-white/10 text-sm font-semibold"
                >
                  {item.label}
                </a>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO SECTION */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 lg:pt-12 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="lg:col-span-5 text-center lg:text-left space-y-6"
          >
            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-black uppercase tracking-tight leading-[1.03] text-white">
              CAMPUS CHAT
              <br />
              THAT&apos;S ALL
              <br />
              FUN &amp; FOCUS
            </h1>

            <p className="text-base sm:text-lg text-[#b5bac1] max-w-md mx-auto lg:mx-0 leading-relaxed">
              UniConnect is great for study groups, campus clubs, and hanging out with
              university friends.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => setDownloadModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-white hover:bg-zinc-100 text-black text-sm sm:text-base font-semibold transition shadow-[0_10px_30px_rgba(255,255,255,0.18)]"
              >
                <Download className="w-4 h-4" />
                Download Now
              </button>

              <button
                type="button"
                onClick={handleOpenInBrowser}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#ff2e55] hover:bg-[#ff1843] text-white text-sm sm:text-base font-semibold transition shadow-[0_10px_34px_rgba(255,46,85,0.5)] hover:shadow-[0_12px_42px_rgba(255,46,85,0.7)]"
              >
                Open UniConnect in Browser
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>

          {/* Right Column: Anti-Gravity Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: "easeOut", delay: 0.1 }}
            className="lg:col-span-7"
          >
            <HeroShowcase />
          </motion.div>
        </div>
      </main>

      {/* Feature Sections for Navbar Anchors */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            id="campus"
            className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 space-y-3 hover:border-[#5865f2]/50 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#5865f2]/20 text-indigo-300 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white">Course &amp; Study Spaces</h2>
            <p className="text-xs text-[#b5bac1] leading-relaxed">
              Organize departments, semester channels, classroom polls, and shared lecture
              PDFs in dedicated spaces with shareable invite links.
            </p>
          </div>

          <div
            id="clubs"
            className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 space-y-3 hover:border-[#ff2e55]/50 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#ff2e55]/20 text-[#ff6b86] flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white">Clubs &amp; Voice Lounges</h2>
            <p className="text-xs text-[#b5bac1] leading-relaxed">
              Hop into peer-to-peer WebRTC audio &amp; video study halls with screen sharing,
              speaking rings, and in-call split chat.
            </p>
          </div>

          <div
            id="safety"
            className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 space-y-3 hover:border-emerald-400/50 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white">Verified Campus Roles</h2>
            <p className="text-xs text-[#b5bac1] leading-relaxed">
              Role-based access control for Students, Class Reps, Faculty, and Admins keeps{" "}
              <code className="text-amber-300">#official-notices</code> trustworthy.
            </p>
          </div>

          <div
            id="support"
            className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 space-y-3 hover:border-fuchsia-400/50 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-fuchsia-500/20 text-fuchsia-300 flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white">Built for Mobile &amp; PWA</h2>
            <p className="text-xs text-[#b5bac1] leading-relaxed">
              Swipe-ready drawers, 100dvh keyboard-safe chat, and one-tap PWA install on
              Windows, macOS, Android, and iOS.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#949ba4]">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="UniConnect" className="w-6 h-6 object-contain" />
          <span className="font-semibold text-white">UniConnect</span>
          <span>• Real-Time Campus Communication</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setDownloadModalOpen(true)}
            className="hover:text-white transition inline-flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ff2e55]" /> Install PWA
          </button>
          <button
            type="button"
            onClick={handleOpenInBrowser}
            className="hover:text-white transition inline-flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5 text-[#5865f2]" /> Launch Web App
          </button>
        </div>
      </footer>

      {/* Auth & Download Modals */}
      <LandingAuthModal
        open={authModalOpen}
        initialTab={authModalTab}
        isGoogleAuthEnabled={isGoogleAuthEnabled}
        onClose={() => setAuthModalOpen(false)}
      />

      <DownloadModal
        open={downloadModalOpen}
        deferredPrompt={deferredPrompt}
        isInstalled={isInstalled}
        onPromptConsumed={() => setDeferredPrompt(null)}
        onOpenBrowserApp={handleOpenInBrowser}
        onClose={() => setDownloadModalOpen(false)}
      />
    </div>
  );
}
