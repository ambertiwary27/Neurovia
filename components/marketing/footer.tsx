import React from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";

export function MarketingFooter() {
  const t = marketingContent.footer;
  const closing = marketingContent.closingBand;

  return (
    <footer className="border-t border-slate-200">
      {/* 1. Ambient Closing Call-to-Action Band with Sky Blue Ambient Glow */}
      <section className="bg-gradient-to-b from-[#0F172A] to-[#0B1320] text-white py-16 sm:py-24 px-6 sm:px-8 relative overflow-hidden">
        {/* Ambient Sky Blue Glow Orb */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[320px] bg-[#0099FF]/15 blur-3xl rounded-full pointer-events-none animate-pulse-glow"
        />

        <div className="max-w-[1240px] mx-auto text-center space-y-6 relative z-10">
          <h2 className="text-3xl sm:text-5xl font-bold max-w-2xl mx-auto leading-tight tracking-tight text-[#FDFDFE]">
            {closing.headline}
          </h2>
          <p className="text-lg sm:text-xl max-w-xl mx-auto leading-relaxed text-slate-300">
            {closing.subheadline}
          </p>
          <div className="pt-4">
            <Link
              href="/auth?mode=signup"
              className="marketing-btn-primary text-[1.1875rem] sm:text-xl px-8 py-3.5 inline-flex items-center justify-center font-bold"
            >
              {closing.primaryCta}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Structured Quiet Footer in Cloudy White */}
      <div className="bg-[#FDFDFE] py-12 px-6 sm:px-8 text-[#475569] text-sm">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <Link
                href="/"
                className="text-xl font-bold text-[#0F172A] inline-flex items-center gap-1 hover:opacity-90 transition"
              >
                <span>Neurovia</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#E8250E] inline-block mb-0.5" />
              </Link>
              <p className="text-sm text-[#475569] max-w-md mt-1 leading-relaxed">
                {t.brandDescription}
              </p>
            </div>

            {/* Navigation Links */}
            <nav
              className="flex flex-wrap gap-x-6 gap-y-3 font-semibold text-[#0F172A]"
              aria-label="Footer Navigation"
            >
              {t.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-[#E8250E] min-h-[48px] inline-flex items-center transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-[#64748B]">
            <p className="max-w-3xl leading-relaxed">
              <strong className="text-[#0F172A]">Non-diagnostic care notice:</strong>{" "}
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
