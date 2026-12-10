"use client";

import React from "react";
import { Share2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function ShareNeuroviaButton() {
  const { dict } = useTranslation();
  const fm = dict.marketing.footer;

  const handleShare = async () => {
    const shareUrl = "https://www.neurovia-care.in";
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: dict.common.appName,
          text: fm.shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to WhatsApp share
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(fm.shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      <span>{fm.shareBtn}</span>
    </button>
  );
}
