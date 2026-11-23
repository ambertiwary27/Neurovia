"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";

export function MobileStickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const windowHeight = window.innerHeight;

      // Show after scrolling past hero (approx 350px), hide when near footer
      const nearBottom = scrollY + windowHeight > docHeight - 450;
      if (scrollY > 350 && !nearBottom) {
        setShow(true);
      } else {
        setShow(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!show) return null;

  return (
    <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-[#FDFDFE]/95 backdrop-blur-md border-t border-slate-200 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-xl animate-fadeIn">
      <Link
        href="/auth?mode=signup"
        className="w-full marketing-btn-primary flex items-center justify-center font-bold text-[1.1875rem]"
      >
        {marketingContent.hero.primaryCta}
      </Link>
    </div>
  );
}
