"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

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
      className="fixed bottom-0 inset-x-0 z-50 p-4 sm:p-6 bg-[#14211F] text-[#FAFBF9] border-t border-[#CBD3CE]/20 shadow-2xl"
    >
      <div className="max-w-[1240px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm leading-relaxed text-[#CBD3CE] max-w-3xl">
          {marketingContent.footer.cookieNotice}{" "}
          <Link
            href="/privacy"
            className="text-[#FAFBF9] underline hover:text-[#0F5C5A] min-h-[48px] inline-flex items-center"
          >
            Learn more in our Privacy Policy
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={handleAccept}
          className="min-h-[48px] px-6 py-2.5 bg-[#FAFBF9] text-[#14211F] font-bold text-sm rounded-[4px] hover:bg-[#E2E8E5] transition cursor-pointer shrink-0"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
