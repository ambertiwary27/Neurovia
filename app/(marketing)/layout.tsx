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
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://www.neurovia-care.in/#organization",
        name: "Neurovia",
        url: "https://www.neurovia-care.in/",
        logo: "https://www.neurovia-care.in/neurovia-icon-512.png",
        description:
          "Cognitive care platform for people living with memory loss, family caregivers, and clinicians, offering gentle daily reminders, adaptive cognitive exercises, familiar voice vault, and location safety.",
        email: "neurovia2707@gmail.com",
        sameAs: ["https://www.linkedin.com/company/neurovia-care/"],
        founder: [
          { "@id": "https://www.neurovia-care.in/founder#amber-kumar-tiwary" },
          { "@id": "https://www.neurovia-care.in/founder#simran-kumari" },
        ],
        member: [
          { "@id": "https://www.neurovia-care.in/founder#nikhil-choudhary" },
        ],
      },
      {
        "@type": "Person",
        "@id": "https://www.neurovia-care.in/founder#amber-kumar-tiwary",
        name: "Amber Kumar Tiwary",
        jobTitle: "Founder",
        url: "https://www.neurovia-care.in/founder",
        worksFor: { "@id": "https://www.neurovia-care.in/#organization" },
        sameAs: ["https://in.linkedin.com/in/amber-kumar-tiwary-074b8a2b0"],
      },
      {
        "@type": "Person",
        "@id": "https://www.neurovia-care.in/founder#simran-kumari",
        name: "Simran Kumari",
        jobTitle: "Co-Founder",
        url: "https://www.neurovia-care.in/founder",
        worksFor: { "@id": "https://www.neurovia-care.in/#organization" },
        sameAs: ["https://www.linkedin.com/in/simran-kumari-2aa755353/"],
      },
      {
        "@type": "Person",
        "@id": "https://www.neurovia-care.in/founder#nikhil-choudhary",
        name: "Nikhil Choudhary",
        jobTitle: "Founding Member",
        url: "https://www.neurovia-care.in/founder",
        worksFor: { "@id": "https://www.neurovia-care.in/#organization" },
      },
      {
        "@type": "SoftwareApplication",
        name: "Neurovia",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web, Android, macOS",
        url: "https://www.neurovia-care.in/",
        publisher: { "@id": "https://www.neurovia-care.in/#organization" },
        inLanguage: ["en", "hi", "as", "bn", "kha", "mni", "nag", "ta", "mr"],
        description:
          "Cognitive care companion for people living with memory loss, family caregivers, and doctors, with reminders, emergency card, family vault, and safety zones.",
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: "49",
          highPrice: "2399",
        },
      },
    ],
  };

  return (
    <div
      className={`${ALL_FONT_VARIABLES} marketing-root min-h-screen flex flex-col`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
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
