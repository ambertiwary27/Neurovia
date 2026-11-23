import React from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";

export function MarketingFooter() {
  const t = marketingContent.footer;
  const closing = marketingContent.closingBand;

  return (
    <footer className="border-t border-[#D9CDB6]">
      {/* 1. Deep Navy Closing Call-to-Action Band */}
      <section className="bg-[#16324F] marketing-band-dark py-16 sm:py-24 px-6 sm:px-8">
        <div className="max-w-[1240px] mx-auto text-center space-y-6">
          <h2 className="text-3xl sm:text-5xl font-serif font-medium max-w-2xl mx-auto leading-tight">
            {closing.headline}
          </h2>
          <p className="text-lg sm:text-xl max-w-xl mx-auto leading-relaxed">
            {closing.subheadline}
          </p>
          <div className="pt-4">
            <Link
              href="/auth?mode=signup"
              className="inline-flex items-center justify-center min-h-[48px] px-8 py-3.5 bg-[#1F5F8B] text-[#FBF7EF] font-bold text-lg rounded-[4px] border border-[#D9CDB6]/40 hover:bg-[#174B6F] transition cursor-pointer"
            >
              {closing.primaryCta}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Structured Quiet Footer */}
      <div className="bg-[#FBF7EF] py-12 px-6 sm:px-8 text-[#435569] text-sm">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <span className="text-xl font-serif font-bold text-[#14263A]">
                Neurovia
              </span>
              <p className="text-sm text-[#435569] max-w-md mt-1 leading-relaxed">
                {t.brandDescription}
              </p>
            </div>

            {/* Navigation Links */}
            <nav
              className="flex flex-wrap gap-x-6 gap-y-3 font-medium text-[#14263A]"
              aria-label="Footer Navigation"
            >
              {t.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-[#1F5F8B] min-h-[48px] inline-flex items-center transition"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="pt-6 border-t border-[#D9CDB6] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-[#435569]">
            <p className="max-w-3xl leading-relaxed">
              <strong>Non-diagnostic care notice:</strong> {t.disclaimer}
            </p>
            <p className="shrink-0">
              &copy; {new Date().getFullYear()} {t.copyright}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
