import React from "react";
import Image from "next/image";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Neurovia — A calmer day for someone living with dementia",
  description:
    "Simple daily reminders, gentle memory exercises, and location safety that help family caregivers care with confidence.",
};

export default function MarketingHomePage() {
  const hero = marketingContent.hero;
  const reminders = marketingContent.reminders;

  return (
    <div className="space-y-20 sm:space-y-32 pb-24">
      {/* 1. HERO SECTION: Left-aligned editorial text + Two-device real view */}
      <section className="pt-10 sm:pt-16 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Headline, Copy, Primary CTA */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-serif font-medium text-[#14211F] leading-[1.15] tracking-tight">
              {hero.headline}
            </h1>

            <p className="text-lg sm:text-xl text-[#4B5B58] leading-relaxed max-w-[58ch]">
              {hero.subheadline}
            </p>

            {/* Action Group: One primary filled button + One text link */}
            <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
              <Link
                href="/auth?mode=signup"
                className="marketing-btn-primary w-full sm:w-auto"
              >
                {hero.primaryCta}
              </Link>
              <Link
                href="/overview"
                className="marketing-link text-[#0F5C5A] font-semibold flex items-center gap-1.5"
              >
                <span>{hero.secondaryCta}</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          {/* Right Column: Two-device hero screenshot pair */}
          <div className="lg:col-span-6 hero-media-reveal">
            <div className="relative mx-auto flex flex-col sm:flex-row items-center justify-center gap-4 lg:gap-6">
              {/* Device 1: Phone (Patient Today view) */}
              <div className="w-[260px] sm:w-[280px] shrink-0 z-10">
                <Image
                  src="/screenshots/hero-patient-phone.png"
                  alt={hero.patientScreenAlt}
                  width={560}
                  height={1120}
                  priority
                  className="marketing-screenshot"
                  sizes="(max-width: 640px) 260px, 280px"
                />
              </div>

              {/* Device 2: Laptop (Caregiver Overview) */}
              <div className="w-full sm:w-[380px] lg:w-[440px] shrink-0 sm:-ml-12 lg:-ml-16 mt-4 sm:mt-12">
                <Image
                  src="/screenshots/hero-caregiver-laptop.png"
                  alt={hero.caregiverScreenAlt}
                  width={880}
                  height={560}
                  priority
                  className="marketing-screenshot"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 380px, 440px"
                />
              </div>
            </div>

            {/* Honest sample data caption */}
            <p className="text-xs text-[#4B5B58] text-center mt-4">
              {hero.caption}
            </p>
          </div>
        </div>
      </section>

      {/* 2. FIRST FEATURE SECTION: Daily Reminders (Full-width real screenshot + 2 sentences) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#CBD3CE] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#0F5C5A] tracking-wide">
              {reminders.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14211F]">
              {reminders.headline}
            </h2>
            <p className="text-lg text-[#4B5B58] leading-relaxed max-w-[64ch]">
              {reminders.description}
            </p>
          </div>

          {/* Full-width Real Product Screenshot */}
          <div className="mt-8 overflow-hidden">
            <Image
              src="/screenshots/reminders-feature.png"
              alt={reminders.screenshotAlt}
              width={1600}
              height={900}
              className="marketing-screenshot w-full"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
