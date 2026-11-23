import React from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";

export function MarketingFooter() {
  const t = marketingContent.footer;
  const closing = marketingContent.closingBand;

  return (
    <footer className="border-t border-[#CBD3CE]">
      {/* 1. Deep Teal Closing Call-to-Action Band */}
      <section className="bg-[#153F45] marketing-band-dark py-16 sm:py-24 px-6 sm:px-8">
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
              className="inline-flex items-center justify-center min-h-[48px] px-8 py-3.5 bg-[#0F5C5A] text-[#FAFBF9] font-bold text-lg rounded-[4px] border border-[#CBD3CE]/40 hover:bg-[#0c4947] transition cursor-pointer"
            >
              {closing.primaryCta}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Structured Quiet Footer */}
      <div className="bg-[#FAFBF9] py-12 px-6 sm:px-8 text-[#4B5B58] text-sm">
        <div className="max-w-[1240px] mx-auto space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <span className="text-xl font-serif font-bold text-[#14211F]">
                Neurovia
              </span>
              <p className="text-sm text-[#4B5B58] max-w-md mt-1 leading-relaxed">
                {t.brandDescription}
              </p>
            </div>

            {/* Navigation Links */}
            <nav
              className="flex flex-wrap gap-x-6 gap-y-3 font-medium text-[#14211F]"
              aria-label="Footer Navigation"
            >
              {t.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="hover:text-[#0F5C5A] min-h-[48px] inline-flex items-center transition"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="pt-6 border-t border-[#CBD3CE] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-[#4B5B58]">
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
