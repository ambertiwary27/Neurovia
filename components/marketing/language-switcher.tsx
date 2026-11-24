"use client";

import React, { useEffect, useState } from "react";
import {
  SUPPORTED_LANGUAGES,
  LANGUAGES_META,
  Language,
  getClientLanguage,
  setLanguageCookie,
} from "@/lib/i18n";
import { Globe } from "lucide-react";

export interface LanguageSwitcherProps {
  className?: string;
  showIcon?: boolean;
  onLanguageChange?: (lang: Language) => void;
}

export function LanguageSwitcher({
  className = "",
  showIcon = true,
  onLanguageChange,
}: LanguageSwitcherProps) {
  const [currentLang, setCurrentLang] = useState<Language>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setCurrentLang(getClientLanguage());
    setMounted(true);

    const onLangChange = (e: Event) => {
      const customEvent = e as CustomEvent<Language>;
      const next = customEvent.detail || getClientLanguage();
      if (next) {
        setCurrentLang(next);
      }
    };
    window.addEventListener("neurovia-lang-change", onLangChange);
    return () => window.removeEventListener("neurovia-lang-change", onLangChange);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextLang = e.target.value as Language;
    setCurrentLang(nextLang);
    setLanguageCookie(nextLang);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("neurovia-lang-change", { detail: nextLang }));
    }
    if (onLanguageChange) {
      onLanguageChange(nextLang);
    }
  };

  return (
    <div className={`relative inline-flex items-center gap-1 sm:gap-1.5 shrink-0 ${className}`}>
      {showIcon && (
        <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ink-soft shrink-0 pointer-events-none" aria-hidden="true" />
      )}
      <label htmlFor="language-select" className="sr-only">
        Select Language
      </label>
      <select
        id="language-select"
        value={mounted ? currentLang : "en"}
        onChange={handleChange}
        aria-label="Select language"
        className="bg-surface text-ink text-xs sm:text-sm font-semibold border border-control-border rounded-xl px-2 sm:px-2.5 py-1.5 h-9 sm:h-10 max-w-[105px] sm:max-w-none text-ellipsis focus-visible:outline-focus cursor-pointer shadow-xs transition hover:border-focus"
      >
        {SUPPORTED_LANGUAGES.map((code) => {
          const meta = LANGUAGES_META[code];
          return (
            <option key={code} value={code}>
              {meta.label} ({meta.nativeName})
            </option>
          );
        })}
      </select>
    </div>
  );
}
