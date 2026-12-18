"use client";

import React, { useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { cn } from "@/lib/utils";

interface GoogleAuthButtonProps {
  callbackUrl: string;
  initialEnabled?: boolean;
  onError: (message: string | null) => void;
  className?: string;
}

const NOT_CONFIGURED_MSG =
  "Google OAuth is not configured on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env / .env.local (local) or Vercel Environment Variables (production), then restart or redeploy.";

export function GoogleAuthButton({
  callbackUrl,
  initialEnabled = false,
  onError,
  className,
}: GoogleAuthButtonProps) {
  const [checking, setChecking] = useState(false);

  const handleClick = async () => {
    onError(null);
    setChecking(true);
    try {
      // Query NextAuth's authoritative /api/auth/providers endpoint on the server
      const providers = await getProviders().catch(() => null);
      let isAvailable = Boolean(providers?.google);

      if (!isAvailable && !providers) {
        const status = await fetch("/api/auth/google-status", { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null);
        isAvailable = Boolean(status?.googleEnabled) || initialEnabled;
      }

      if (!isAvailable) {
        onError(NOT_CONFIGURED_MSG);
        return;
      }

      await signIn("google", { callbackUrl });
    } finally {
      setChecking(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={checking}
      className={cn(
        "w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-100 disabled:opacity-70 text-[#1e1f22] text-sm font-semibold transition",
        className
      )}
    >
      <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
        />
      </svg>
      {checking ? "Connecting to Google..." : "Continue with Google"}
    </button>
  );
}
