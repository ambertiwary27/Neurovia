"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getMarketingContent } from "@/content/marketing";
import { useTranslation } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { MenuIcon, CloseIcon } from "./icons";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";

interface HeaderProps {
  currentPath?: string;
}

export function MarketingHeader({ currentPath = "/" }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const { lang, dict } = useTranslation();
  const content = getMarketingContent(lang);
  const t = content.nav;
  const hm = dict.marketing.header;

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

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-line transition-all">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="text-2xl font-bold text-ink tracking-tight hover:opacity-95 transition min-h-[48px] inline-flex items-center gap-2.5 group"
        >
          <Image
            src="/neurovia-icon-192.png"
            alt=""
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg shadow-xs"
          />
          <span>{t.brand}</span>
          <span className="w-2 h-2 rounded-full bg-accent inline-block mb-1 group-hover:scale-125 transition-transform" />
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden lg:flex items-center gap-8 text-[1rem] font-medium text-ink-soft"
          aria-label={hm.mainNavAria}
        >
          <Link
            href="/overview"
            className={`min-h-[48px] inline-flex items-center hover:text-accent transition-colors relative py-1 ${
              currentPath === "/overview"
                ? "text-accent font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-accent after:rounded-full"
                : ""
            }`}
          >
            {t.howItWorks}
          </Link>
          <Link
            href="/pricing"
            className={`min-h-[48px] inline-flex items-center hover:text-accent transition-colors relative py-1 ${
              currentPath === "/pricing"
                ? "text-accent font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-accent after:rounded-full"
                : ""
            }`}
          >
            {t.pricing}
          </Link>
          <Link
            href="/contact"
            className={`min-h-[48px] inline-flex items-center hover:text-accent transition-colors relative py-1 ${
              currentPath === "/contact"
                ? "text-accent font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-accent after:rounded-full"
                : ""
            }`}
          >
            {t.contact}
          </Link>
        </nav>

        {/* Actions & Language Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Accessible Universal Language Switcher */}
          <LanguageSwitcher />
          <ThemeToggle />

          {/* Desktop Auth & CTAs (strictly hidden below lg / 1024px) */}
          <div className="hidden lg:flex items-center gap-3">
            {isSignedIn ? (
              <Link href="/dashboard" className="marketing-btn-primary">
                {hm.dashboard}
              </Link>
            ) : (
              <>
                <Link
                  href="/auth"
                  className="text-[0.95rem] font-semibold text-ink-soft hover:text-accent px-2 min-h-[48px] inline-flex items-center transition-colors"
                >
                  {t.signIn}
                </Link>

                <Link
                  href="/auth?mode=signup"
                  className="marketing-btn-primary"
                >
                  {t.getStarted}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden min-h-[44px] min-w-[44px] p-2 text-ink hover:text-accent hover:bg-sky-50 rounded-xl inline-flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-focus"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.menuClose : t.menuOpen}
          >
            {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dialog / Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-line bg-surface px-6 py-6 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-3 text-lg font-medium text-ink">
            <Link
              href="/overview"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-accent transition-colors"
            >
              {t.howItWorks}
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-accent transition-colors"
            >
              {t.pricing}
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-accent transition-colors"
            >
              {t.contact}
            </Link>
            {!isSignedIn && (
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[48px] flex items-center hover:text-accent transition-colors"
              >
                {t.signIn}
              </Link>
            )}
          </nav>
          <div className="pt-2">
            <Link
              href={isSignedIn ? "/dashboard" : "/auth?mode=signup"}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full marketing-btn-primary"
            >
              {isSignedIn ? hm.dashboard : t.getStarted}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
