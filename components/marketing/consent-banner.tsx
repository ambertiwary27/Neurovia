"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getMarketingContent } from "@/content/marketing";
import { useCurrentLanguage } from "@/lib/i18n";

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);
  const lang = useCurrentLanguage();
  const content = getMarketingContent(lang);
  const t = content.footer;

  useEffect(() => {
    try {
      const consent = localStorage.getItem("neurovia_privacy_acknowledged");
      if (!consent) {
        setVisible(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem("neurovia_privacy_acknowledged", "true");
    } catch {
      // Ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Privacy and cookies"
      className="fixed bottom-0 inset-x-0 z-50 p-4 sm:p-6 bg-navy/95 backdrop-blur-md text-surface border-t border-slate-800 shadow-2xl"
    >
      <div className="max-w-[1240px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm leading-relaxed text-slate-300 max-w-3xl">
          {t.cookieNotice}{" "}
          <Link
            href="/privacy"
            className="text-surface underline hover:text-sky min-h-[48px] inline-flex items-center transition-colors"
          >
            Learn more in our Privacy Policy
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={handleAccept}
          className="min-h-[48px] px-6 py-2.5 bg-white text-ink font-bold text-sm rounded-xl hover:bg-slate-100 transition-all cursor-pointer shrink-0 shadow-md"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
