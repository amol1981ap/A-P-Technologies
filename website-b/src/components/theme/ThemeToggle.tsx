"use client";

import { useTheme } from "./ThemeProvider";
import { Sun, Moon } from "lucide-react";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!mounted) {
    return (
      <div className={`h-9 w-9 border border-brand-border bg-brand-steel/50 ${className}`} />
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      type="button"
      aria-label={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
      title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
      className={`group relative flex h-9 items-center gap-2 border border-brand-border bg-brand-steel px-2.5 py-1 text-xs font-mono tracking-wider text-brand-gray transition-all hover:border-brand-offwhite/40 hover:text-brand-offwhite cursor-pointer ${className}`}
    >
      <div className="relative flex h-4 w-4 items-center justify-center">
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-brand-amber transition-transform duration-300 group-hover:rotate-45" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-brand-offwhite transition-transform duration-300 group-hover:-rotate-12" />
        )}
      </div>
      <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-widest">
        {isDark ? "LIGHT" : "DARK"}
      </span>
      <span className="sr-only">Toggle theme</span>
    </button>
  );
}
