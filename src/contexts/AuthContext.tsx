"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { SessionProvider, useSession, signOut } from "next-auth/react";
import { User, UserStatus } from "@/types";
import { apiFetch, setStoredToken } from "@/lib/api";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  logout: () => Promise<void>;
  updateMyProfile: (patch: {
    name?: string;
    bio?: string;
    department?: string;
    semester?: number | null;
    avatarUrl?: string | null;
    status?: UserStatus;
  }) => Promise<User>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthContextInner({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession();
  const [userOverride, setUserOverride] = useState<User | null>(null);

  const token = session?.apiToken || null;
  const user = userOverride || session?.user || null;
  const loading = status === "loading";

  useEffect(() => {
    setStoredToken(token);
    if (!session?.user) {
      setUserOverride(null);
    }
  }, [token, session?.user]);

  const refreshUser = useCallback(async () => {
    await update();
    if (token) {
      try {
        const res = await apiFetch<{ user: User }>("/api/users/me");
        setUserOverride(res.user);
      } catch {
        // Ignore
      }
    }
  }, [token, update]);

  const logout = useCallback(async () => {
    setStoredToken(null);
    setUserOverride(null);
    await signOut({ callbackUrl: "/" });
  }, []);

  const updateMyProfile = useCallback(
    async (patch: {
      name?: string;
      bio?: string;
      department?: string;
      semester?: number | null;
      avatarUrl?: string | null;
      status?: UserStatus;
    }) => {
      const res = await apiFetch<{ user: User }>("/api/users/me/profile", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setUserOverride(res.user);
      await update();
      return res.user;
    },
    [update]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        logout,
        updateMyProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextInner>{children}</AuthContextInner>
    </SessionProvider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
