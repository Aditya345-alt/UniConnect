import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        discord: {
          rail: "#121214",
          sidebar: "#121214",
          chat: "#1a1a1e",
          input: "#222327",
          card: "#1c1d20",
          hover: "#1e1f23",
          active: "#26272c",
          blurple: "#5865f2",
          "blurple-hover": "#4752c4",
          banner: "#1a23f0",
          green: "#23a55a",
          yellow: "#f0b232",
          red: "#f23f43",
          muted: "#7c7f87",
          secondary: "#b5bac1",
          primary: "#f2f3f5",
          border: "rgba(255,255,255,0.06)",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.15)", opacity: "0" },
          "100%": { transform: "scale(1.15)", opacity: "0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.8s cubic-bezier(0.215, 0.61, 0.355, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
