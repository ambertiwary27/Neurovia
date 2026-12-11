"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { getMarketingContent } from "@/content/marketing";
import { useTranslation } from "@/lib/i18n";
import { ShareNeuroviaButton } from "@/components/marketing/share-button";

export function MarketingFooter() {
  const { lang, dict } = useTranslation();
  const content = getMarketingContent(lang);
  const t = content.footer;
  const fm = dict.marketing.footer;
  const closing = content.closingBand;

  return (
    <footer className="!block !w-full !p-0 !min-h-0 border-t border-slate-200">
      {/* 1. Ambient Closing Call-to-Action Band with Sky Blue Ambient Glow */}
      <section className="bg-gradient-to-b from-navy to-navy text-white py-16 sm:py-24 px-6 sm:px-8 relative overflow-hidden">
        {/* Ambient Sky Blue Glow Orb */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[320px] bg-sky/15 blur-3xl rounded-full pointer-events-none animate-pulse-glow"
        />

        <div className="max-w-[1240px] mx-auto text-center space-y-6 relative z-10">
          <h2 className="text-3xl sm:text-5xl font-bold max-w-2xl mx-auto leading-tight tracking-tight !text-white">
            {closing.headline}
          </h2>
          <p className="text-lg sm:text-xl max-w-xl mx-auto leading-relaxed text-slate-300">
            {closing.subheadline}
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/auth?mode=signup"
              className="marketing-btn-primary text-[1.1875rem] sm:text-xl px-8 py-3.5 inline-flex items-center justify-center font-bold"
            >
              {closing.primaryCta}
            </Link>
            <ShareNeuroviaButton />
          </div>
        </div>
      </section>

      {/* 2. Structured Quiet Footer in Cloudy White */}
      <div className="bg-surface py-12 px-6 sm:px-8 text-ink-soft text-sm">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <Link
                href="/"
                className="text-xl font-bold text-ink inline-flex items-center gap-2 hover:opacity-90 transition"
              >
                <Image
                  src="/neurovia-icon-192.png"
                  alt=""
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-lg shadow-xs"
                />
                <span>{dict.common.appName}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block mb-0.5" />
              </Link>
              <p className="text-sm text-ink-soft max-w-md mt-1 leading-relaxed">
                {t.brandDescription}
              </p>
            </div>

            {/* Navigation Links */}
            <nav
              className="flex flex-wrap gap-x-6 gap-y-3 font-semibold text-ink"
              aria-label={fm.navAria}
            >
              {t.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-accent min-h-[48px] inline-flex items-center transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/founder"
                className="hover:text-accent min-h-[48px] inline-flex items-center transition-colors"
              >
                {dict.marketing.founders.footerLink}
              </Link>
            </nav>
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-ink-soft">
            <p className="max-w-3xl leading-relaxed">
              <strong className="text-ink">{fm.nonDiagnosticLabel}</strong>{" "}
              {t.disclaimer}
            </p>
            <p className="shrink-0 font-medium">
              &copy; {new Date().getFullYear()} {t.copyright}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
