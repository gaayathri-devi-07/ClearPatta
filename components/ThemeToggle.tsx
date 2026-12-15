"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

export function usePalette() {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  const dark = !mounted || resolvedTheme !== "light";
  return dark
    ? { dark, canvas: "#050505", surface: "#0B0B0E", line: "#2a2a34", ink: "#EDEDF0", muted: "#6b6b76", accent: "#C4B5FD", accent2: "#FFD1DC", critical: "#EF4444", warn: "#F59E0B", clear: "#10B981" }
    : { dark, canvas: "#F7F4EC", surface: "#FDFBF7", line: "#cfc7b6", ink: "#141417", muted: "#8d877b", accent: "#5B4B8A", accent2: "#9E4758", critical: "#DC2626", warn: "#D97706", clear: "#059669" };
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = !mounted || resolvedTheme !== "light";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to Warm Vellum light mode" : "Switch to Obsidian dark mode"}
      className={`inline-flex h-8 items-center gap-2 rounded-full border border-line px-3 text-xs text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-accent ${className}`}
    >
      {dark ? <Moon size={13} /> : <Sun size={13} />}
      <span className="hidden sm:inline">{dark ? "Obsidian" : "Vellum"}</span>
    </button>
  );
}
