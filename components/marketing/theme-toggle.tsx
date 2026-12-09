"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function ThemeToggle() {
  const { dict } = useTranslation();
  const hm = dict.marketing.header;
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    const nextTheme = nextDark ? "dark" : "light";
    setIsDark(nextDark);
    try {
      localStorage.setItem("neurovia_theme", nextTheme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    document.documentElement.setAttribute("data-theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextDark);
  };

  const targetLabel = isDark ? hm.themeLight : hm.themeDark;
  const ariaLabel = hm.toggleThemeAria.replace("{{mode}}", targetLabel);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={mounted ? ariaLabel : hm.themeDark}
      aria-pressed={mounted ? isDark : false}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--card-border)] bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
    >
      {mounted && isDark ? (
        <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-ink-soft" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{mounted ? targetLabel : hm.themeDark}</span>
    </button>
  );
}
