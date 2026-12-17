"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldCheck, Search, PlusCircle } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { apiFetch } from "@/lib/api";
import { User, UserRole } from "@/types";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";

interface AdminPanelModalProps {
  open: boolean;
  currentUserId: string;
  onClose: () => void;
  onOpenCreateSpace: () => void;
}

export function AdminPanelModal({
  open,
  currentUserId,
  onClose,
  onOpenCreateSpace,
}: AdminPanelModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      const res = await apiFetch<{ users: User[] }>(`/api/admin/users${q}`);
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open, loadUsers]);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setUpdatingId(userId);
    setError(null);
    try {
      const res = await apiFetch<{ user: User }>(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Campus Admin Panel"
      subtitle="Manage registered campus users, roles, and official spaces"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#949ba4] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search registered users by name, roll number, or email..."
              className="w-full rounded-xl bg-[#1e1f22] border border-white/10 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCreateSpace();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold shrink-0"
          >
            <PlusCircle className="w-4 h-4" /> Create Official Space
          </button>
        </div>

        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1">
          {loading ? (
            <p className="text-xs text-[#949ba4] text-center py-8">Loading registered users...</p>
          ) : users.length === 0 ? (
            <p className="text-xs text-[#949ba4] text-center py-8">
              No registered users matched your search.
            </p>
          ) : (
            users.map((u) => (
              <div
                key={u.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#1e1f22] border border-white/5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={u.name}
                    avatarUrl={u.avatarUrl}
                    status={u.status}
                    size="sm"
                    showStatus
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-[#f2f3f5] truncate">
                        {u.name}
                      </span>
                      <RoleBadge role={u.role} compact />
                      {u.id === currentUserId && (
                        <span className="text-[10px] text-[#5865f2] font-semibold">(You)</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#949ba4] truncate">
                      {u.rollNumber || "Pending onboarding"} • {u.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#949ba4] hidden sm:block" />
                  <select
                    value={u.role}
                    disabled={updatingId === u.id}
                    onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                    className="rounded-lg bg-[#2b2d31] border border-white/10 px-2.5 py-1.5 text-xs font-medium text-[#f2f3f5] focus:outline-none focus:border-[#5865f2]"
                  >
                    <option value="STUDENT">STUDENT</option>
                    <option value="CR">CR</option>
                    <option value="FACULTY">FACULTY</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ResponsiveModal>
  );
}
