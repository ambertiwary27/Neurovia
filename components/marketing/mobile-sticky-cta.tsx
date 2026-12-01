"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getMarketingContent } from "@/content/marketing";
import { useTranslation } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

export function MobileStickyCta() {
  const [show, setShow] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const pathname = usePathname();
  const { lang, dict } = useTranslation();
  const content = getMarketingContent(lang);

  useEffect(() => {
    let active = true;
    try {
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (active) setIsSignedIn(Boolean(data?.session));
        })
        .catch(() => {});
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setIsSignedIn(Boolean(session));
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      return undefined;
    }
  }, []);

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

  // Never show the marketing signup sticky bar on the pricing checkout page
  if (!show || pathname === "/pricing") return null;

  return (
    <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-surface/95 backdrop-blur-md border-t border-[var(--card-border)] pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-xl animate-fadeIn">
      <Link
        href={isSignedIn ? "/dashboard" : "/auth?mode=signup"}
        className="w-full marketing-btn-primary flex items-center justify-center font-bold text-[1.1875rem]"
      >
        {isSignedIn ? dict.marketing.header.dashboard : content.hero.primaryCta}
      </Link>
    </div>
  );
}
