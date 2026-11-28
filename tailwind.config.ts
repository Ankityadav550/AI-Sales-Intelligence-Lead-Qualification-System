import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0B0D12",
        surface: "#12161F",
        elevated: "#191F2B",
        border: "rgba(148, 163, 184, 0.14)",
        primary: {
          DEFAULT: "#6366F1",
          foreground: "#F8FAFC",
        },
        accent: {
          DEFAULT: "#8B5CF6",
          foreground: "#F8FAFC",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        foreground: "#F8FAFC",
        muted: {
          DEFAULT: "#191F2B",
          foreground: "#94A3B8",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px -6px rgba(99, 102, 241, 0.35)",
        "glow-hot": "0 0 20px -4px rgba(239, 68, 68, 0.45)",
        "glow-warm": "0 0 20px -4px rgba(245, 158, 11, 0.4)",
        "glow-cold": "0 0 20px -4px rgba(59, 130, 246, 0.35)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.65)",
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
