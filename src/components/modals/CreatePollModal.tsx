"use client";

import React, { useState } from "react";
import { Plus, Trash2, BarChart2 } from "lucide-react";
import { ResponsiveModal } from "./ResponsiveModal";
import { apiFetch } from "@/lib/api";

interface CreatePollModalProps {
  open: boolean;
  channelId: string;
  channelName: string;
  onClose: () => void;
}

export function CreatePollModal({
  open,
  channelId,
  channelName,
  onClose,
}: CreatePollModalProps) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddOption = () => {
    if (options.length < 6) setOptions([...options, ""]);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== idx));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedOptions = options.map((o) => o.trim()).filter(Boolean);
    if (question.trim().length < 3) {
      setError("Please enter a poll question (at least 3 characters).");
      return;
    }
    if (cleanedOptions.length < 2) {
      setError("Please provide at least 2 options.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(`/api/channels/${channelId}/polls`, {
        method: "POST",
        body: JSON.stringify({
          question: question.trim(),
          options: cleanedOptions,
          allowMultiple,
        }),
      });
      setQuestion("");
      setOptions(["", ""]);
      setAllowMultiple(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create poll");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Create Classroom Poll"
      subtitle={`Posting to #${channelName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#b5bac1] mb-1.5">
            Question
          </label>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Which slot works best for tomorrow's lab review?"
            className="w-full rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2.5 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#b5bac1]">
              Options ({options.length}/6)
            </label>
            {options.length < 6 && (
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center gap-1 text-xs text-[#5865f2] hover:text-indigo-400 font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Option
              </button>
            )}
          </div>

          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={opt}
                onChange={(e) => {
                  const next = [...options];
                  next[idx] = e.target.value;
                  setOptions(next);
                }}
                placeholder={`Option ${idx + 1}`}
                className="flex-1 rounded-lg bg-[#1e1f22] border border-white/10 px-3 py-2 text-sm text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  className="p-2 rounded-lg text-[#949ba4] hover:text-rose-400 hover:bg-[#35373c]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#b5bac1] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allowMultiple}
            onChange={(e) => setAllowMultiple(e.target.checked)}
            className="rounded border-white/20 bg-[#1e1f22] text-[#5865f2]"
          />
          Allow students to select multiple answers
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#b5bac1] hover:bg-[#35373c]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            <BarChart2 className="w-3.5 h-3.5" />
            {submitting ? "Posting..." : "Post Poll"}
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
}

