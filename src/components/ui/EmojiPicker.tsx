"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, Clock, Smile, ThumbsUp, GraduationCap, Laptop, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmojiEntry {
  emoji: string;
  keywords: string;
}

interface EmojiCategory {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: EmojiEntry[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "smileys",
    label: "Smileys",
    icon: Smile,
    items: [
      { emoji: "😀", keywords: "grinning happy smile" },
      { emoji: "😄", keywords: "smile happy laugh" },
      { emoji: "😁", keywords: "grin teeth happy" },
      { emoji: "😂", keywords: "joy laugh cry lol" },
      { emoji: "🤣", keywords: "rofl laugh floor" },
      { emoji: "😊", keywords: "blush smile warm" },
      { emoji: "😇", keywords: "angel halo innocent" },
      { emoji: "🙂", keywords: "slight smile ok" },
      { emoji: "😉", keywords: "wink flirt" },
      { emoji: "😍", keywords: "heart eyes love" },
      { emoji: "🤩", keywords: "star struck amazed" },
      { emoji: "🥳", keywords: "party celebrate birthday" },
      { emoji: "😎", keywords: "cool sunglasses" },
      { emoji: "🤓", keywords: "nerd glasses study geek" },
      { emoji: "🧐", keywords: "monocle inspect think" },
      { emoji: "🤔", keywords: "thinking hmm" },
      { emoji: "🤨", keywords: "raised eyebrow sus" },
      { emoji: "😮", keywords: "wow surprised open" },
      { emoji: "🤯", keywords: "mind blown shocked" },
      { emoji: "😴", keywords: "sleep tired zzz" },
      { emoji: "😅", keywords: "sweat nervous relief" },
      { emoji: "😭", keywords: "cry sad sob" },
      { emoji: "😤", keywords: "huff determined" },
      { emoji: "🙃", keywords: "upside down sarcastic" },
    ],
  },
  {
    id: "reactions",
    label: "Reactions",
    icon: ThumbsUp,
    items: [
      { emoji: "👍", keywords: "thumbs up yes good approve" },
      { emoji: "👎", keywords: "thumbs down no" },
      { emoji: "👏", keywords: "clap applause bravo" },
      { emoji: "🙌", keywords: "hands up hooray praise" },
      { emoji: "🙏", keywords: "please pray thank you namaste" },
      { emoji: "🤝", keywords: "handshake deal agree" },
      { emoji: "✌️", keywords: "peace victory" },
      { emoji: "🤞", keywords: "fingers crossed luck" },
      { emoji: "💪", keywords: "muscle strong flex gym" },
      { emoji: "👋", keywords: "wave hello hi bye" },
      { emoji: "👀", keywords: "eyes look watching" },
      { emoji: "🫶", keywords: "heart hands love" },
      { emoji: "❤️", keywords: "red heart love" },
      { emoji: "💜", keywords: "purple heart" },
      { emoji: "🔥", keywords: "fire lit hot awesome" },
      { emoji: "💯", keywords: "100 hundred perfect" },
      { emoji: "✅", keywords: "check done yes verified" },
      { emoji: "❌", keywords: "cross no wrong cancel" },
    ],
  },
  {
    id: "campus",
    label: "Campus",
    icon: GraduationCap,
    items: [
      { emoji: "🎓", keywords: "graduation cap campus student" },
      { emoji: "📚", keywords: "books study library" },
      { emoji: "📖", keywords: "book read notes" },
      { emoji: "📝", keywords: "memo exam write notes" },
      { emoji: "✏️", keywords: "pencil edit draw" },
      { emoji: "📌", keywords: "pin notice important" },
      { emoji: "📢", keywords: "megaphone notice announcement" },
      { emoji: "🏫", keywords: "school campus college" },
      { emoji: "🧪", keywords: "lab science experiment" },
      { emoji: "🔬", keywords: "microscope research bio" },
      { emoji: "📐", keywords: "ruler math geometry" },
      { emoji: "📊", keywords: "chart poll data graph" },
      { emoji: "📅", keywords: "calendar schedule date exam" },
      { emoji: "⏰", keywords: "alarm clock deadline time" },
      { emoji: "☕", keywords: "coffee caffeine study" },
      { emoji: "🍕", keywords: "pizza food hackathon" },
    ],
  },
  {
    id: "tech",
    label: "Tech",
    icon: Laptop,
    items: [
      { emoji: "💻", keywords: "laptop computer code dev" },
      { emoji: "🖥️", keywords: "desktop monitor screen" },
      { emoji: "⌨️", keywords: "keyboard type" },
      { emoji: "🐛", keywords: "bug debug error" },
      { emoji: "🚀", keywords: "rocket launch ship fast" },
      { emoji: "⚡", keywords: "zap lightning fast energy" },
      { emoji: "💡", keywords: "bulb idea bright" },
      { emoji: "🔧", keywords: "wrench fix tool" },
      { emoji: "⚙️", keywords: "gear settings config" },
      { emoji: "📡", keywords: "satellite signal network" },
      { emoji: "🎧", keywords: "headphones audio music" },
      { emoji: "🎙️", keywords: "mic voice call" },
      { emoji: "📹", keywords: "video camera call" },
      { emoji: "📎", keywords: "paperclip attach file" },
      { emoji: "📄", keywords: "document pdf page" },
      { emoji: "🔒", keywords: "lock private secure" },
    ],
  },
  {
    id: "symbols",
    label: "Fun & Symbols",
    icon: Sparkles,
    items: [
      { emoji: "🎉", keywords: "tada party confetti celebrate" },
      { emoji: "🎊", keywords: "confetti celebrate" },
      { emoji: "🏆", keywords: "trophy win award hackathon" },
      { emoji: "🥇", keywords: "first gold medal win" },
      { emoji: "🌟", keywords: "star glow shine" },
      { emoji: "✨", keywords: "sparkles magic clean" },
      { emoji: "🎯", keywords: "target bullseye goal" },
      { emoji: "💬", keywords: "speech bubble chat" },
      { emoji: "❓", keywords: "question help doubt" },
      { emoji: "❗", keywords: "exclamation alert" },
      { emoji: "⚠️", keywords: "warning caution" },
      { emoji: "🔔", keywords: "bell notification alert" },
      { emoji: "🎶", keywords: "music notes chill" },
      { emoji: "🎮", keywords: "game controller" },
      { emoji: "🏀", keywords: "basketball sports" },
      { emoji: "⚽", keywords: "soccer football sports" },
    ],
  },
];

const RECENT_KEY = "uniconnect_recent_emojis";
const DEFAULT_RECENT = ["👍", "🔥", "😂", "❤️", "🚀", "🎓", "📚", "🎉"];

function loadRecentEmojis(): string[] {
  if (typeof window === "undefined") return DEFAULT_RECENT;
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return DEFAULT_RECENT;
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RECENT;
  } catch {
    return DEFAULT_RECENT;
  }
}

function saveRecentEmoji(emoji: string) {
  if (typeof window === "undefined") return;
  try {
    const current = loadRecentEmojis().filter((e) => e !== emoji);
    const next = [emoji, ...current].slice(0, 16);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
  className?: string;
}

export function EmojiPicker({ onSelect, onClose, className }: EmojiPickerProps) {
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string>("recent");
  const [recent, setRecent] = useState<string[]>(DEFAULT_RECENT);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRecent(loadRecentEmojis());
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const results: EmojiEntry[] = [];
    for (const cat of EMOJI_CATEGORIES) {
      for (const item of cat.items) {
        if (item.keywords.includes(q) || item.emoji === q) {
          results.push(item);
        }
      }
    }
    return results;
  }, [search]);

  const handlePick = (emoji: string) => {
    saveRecentEmoji(emoji);
    setRecent(loadRecentEmojis());
    onSelect(emoji);
  };

  const activeCategoryObj = EMOJI_CATEGORIES.find((c) => c.id === activeCat);

  return (
    <div
      ref={rootRef}
      className={cn(
        "w-72 sm:w-80 rounded-2xl bg-[#1c1d20] border border-white/[0.08] shadow-2xl overflow-hidden z-40",
        className
      )}
    >
      {/* Search Bar */}
      <div className="p-2.5 border-b border-white/[0.06] bg-[#121214]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#949ba4] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emojis (e.g. fire, book, laugh)..."
            className="w-full rounded-lg bg-[#2b2d31] border border-white/10 pl-8 pr-2.5 py-1.5 text-xs text-[#f2f3f5] placeholder-[#949ba4] focus:outline-none focus:border-[#5865f2]"
          />
        </div>
      </div>

      {/* Category Tabs */}
      {!filteredItems && (
        <div className="flex items-center justify-around px-2 py-1.5 border-b border-black/20 bg-[#232428]">
          <button
            type="button"
            onClick={() => setActiveCat("recent")}
            title="Frequently Used"
            className={cn(
              "p-1.5 rounded-lg transition",
              activeCat === "recent"
                ? "bg-[#5865f2] text-white"
                : "text-[#949ba4] hover:text-white hover:bg-[#35373c]"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
          </button>
          {EMOJI_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                title={cat.label}
                className={cn(
                  "p-1.5 rounded-lg transition",
                  activeCat === cat.id
                    ? "bg-[#5865f2] text-white"
                    : "text-[#949ba4] hover:text-white hover:bg-[#35373c]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      )}

      {/* Emoji Grid */}
      <div className="p-2.5 h-52 overflow-y-auto">
        {filteredItems ? (
          filteredItems.length === 0 ? (
            <p className="text-xs text-[#949ba4] text-center py-10">
              No emojis matched &ldquo;{search}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {filteredItems.map((item) => (
                <button
                  key={item.emoji}
                  type="button"
                  onClick={() => handlePick(item.emoji)}
                  title={item.keywords}
                  className="h-9 rounded-lg hover:bg-[#404249] flex items-center justify-center text-xl transition"
                >
                  {item.emoji}
                </button>
              ))}
            </div>
          )
        ) : activeCat === "recent" ? (
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#949ba4] mb-1.5 px-1">
                Frequently Used
              </p>
              <div className="grid grid-cols-7 gap-1">
                {recent.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handlePick(em)}
                    className="h-9 rounded-lg hover:bg-[#404249] flex items-center justify-center text-xl transition"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#949ba4] mb-1.5 px-1">
                Campus Favorites
              </p>
              <div className="grid grid-cols-7 gap-1">
                {EMOJI_CATEGORIES[2].items.slice(0, 14).map((item) => (
                  <button
                    key={item.emoji}
                    type="button"
                    onClick={() => handlePick(item.emoji)}
                    className="h-9 rounded-lg hover:bg-[#404249] flex items-center justify-center text-xl transition"
                  >
                    {item.emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#949ba4] mb-1.5 px-1">
              {activeCategoryObj?.label}
            </p>
            <div className="grid grid-cols-7 gap-1">
              {activeCategoryObj?.items.map((item) => (
                <button
                  key={item.emoji}
                  type="button"
                  onClick={() => handlePick(item.emoji)}
                  title={item.keywords}
                  className="h-9 rounded-lg hover:bg-[#404249] flex items-center justify-center text-xl transition"
                >
                  {item.emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
