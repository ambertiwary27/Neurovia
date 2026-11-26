import React from "react";
import "../tokens.css";
import { ALL_FONT_VARIABLES } from "@/lib/fonts";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { ConsentBanner } from "@/components/marketing/consent-banner";
import { MobileStickyCta } from "@/components/marketing/mobile-sticky-cta";
import { SkipToMainLink } from "@/components/marketing/skip-link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${ALL_FONT_VARIABLES} marketing-root min-h-screen flex flex-col`}
    >
      {/* 1. Skip link as first focusable element */}
      <SkipToMainLink />

      {/* 2. Marketing Header */}
      <MarketingHeader />

      {/* 3. Main Content Container */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* 4. Marketing Footer */}
      <MarketingFooter />

      {/* 5. Mobile Sticky CTA & Consent Notice */}
      <MobileStickyCta />
      <ConsentBanner />
    </div>
  );
}
