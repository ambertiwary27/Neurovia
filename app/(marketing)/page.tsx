import React from "react";
import Image from "next/image";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Neurovia — A calmer day for someone living with dementia",
  description:
    "Simple daily reminders, gentle memory exercises, and location safety that help family caregivers care with confidence.",
};

export default function MarketingHomePage() {
  const {
    hero,
    reminders,
    activities,
    vault,
    safety,
    careCircle,
    languages,
    pricingSummary,
    dataPrivacy,
  } = marketingContent;

  return (
    <div className="space-y-20 sm:space-y-32 pb-24">
      {/* 1. HERO SECTION: Light sky blue band + Left-aligned editorial text + Two-device real view */}
      <div className="bg-[#DCEBF7] pb-14 sm:pb-20">
        <section className="pt-10 sm:pt-16 max-w-[1240px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Headline, Copy, Primary CTA */}
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-serif font-medium text-[#14263A] leading-[1.15] tracking-tight">
                {hero.headline}
              </h1>

              <p className="text-lg sm:text-xl text-[#435569] leading-relaxed max-w-[58ch]">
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
                  className="marketing-link text-[#1F5F8B] font-semibold flex items-center gap-1.5"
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
              <p className="text-xs text-[#435569] text-center mt-4">
                {hero.caption}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 2. DAILY REMINDERS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {reminders.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {reminders.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {reminders.description}
            </p>
          </div>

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

      {/* 3. MEMORY ACTIVITIES AND GAMES */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {activities.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {activities.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {activities.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden">
            <Image
              src="/screenshots/activities-feature.png"
              alt={activities.screenshotAlt}
              width={1600}
              height={900}
              className="marketing-screenshot w-full"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        </div>
      </section>

      {/* 4. FAMILY PHOTO AND VOICE VAULT */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {vault.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {vault.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {vault.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden">
            <Image
              src="/screenshots/vault-feature.png"
              alt={vault.screenshotAlt}
              width={1600}
              height={900}
              className="marketing-screenshot w-full"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        </div>
      </section>

      {/* 5. SAFETY ZONES AND SOS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {safety.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {safety.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {safety.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden">
            <Image
              src="/screenshots/safety-feature.png"
              alt={safety.screenshotAlt}
              width={1600}
              height={900}
              className="marketing-screenshot w-full"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        </div>
      </section>

      {/* 6. CARE CIRCLE FOR CAREGIVERS AND DOCTORS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {careCircle.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {careCircle.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {careCircle.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden">
            <Image
              src="/screenshots/circle-feature.png"
              alt={careCircle.screenshotAlt}
              width={1600}
              height={900}
              className="marketing-screenshot w-full"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        </div>
      </section>

      {/* 7. LANGUAGES SUPPORTED */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {languages.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
              {languages.headline}
            </h2>
            <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
              {languages.description}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
            {languages.list.map((lang) => (
              <div
                key={lang.code}
                className="p-4 bg-[#FBF7EF] border border-[#D9CDB6] rounded-xl text-center space-y-1 transition hover:border-[#1F5F8B]"
              >
                <div className="font-serif font-bold text-lg text-[#14263A]">
                  {"script" in lang ? lang.script : lang.name}
                </div>
                <div className="text-xs text-[#435569]">
                  {lang.name}
                </div>
                {"region" in lang && lang.region ? (
                  <div className="text-[10px] text-[#1F5F8B] font-semibold">
                    {lang.region}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. PRICING SUMMARY */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-4">
              <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
                {pricingSummary.badge}
              </span>
              <h2 className="text-2xl sm:text-4xl font-serif font-medium text-[#14263A]">
                {pricingSummary.headline}
              </h2>
              <p className="text-lg text-[#435569] leading-relaxed max-w-[64ch]">
                {pricingSummary.description}
              </p>
            </div>

            <Link
              href="/pricing"
              className="marketing-link text-[#1F5F8B] font-semibold flex items-center gap-1.5 shrink-0"
            >
              <span>{pricingSummary.cta}</span>
              <ArrowRightIcon />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-4xl mx-auto">
            {pricingSummary.plans.map((plan) => (
              <div
                key={plan.id}
                className={`p-6 sm:p-8 rounded-2xl border ${
                  plan.highlight
                    ? "bg-[#FBF7EF] border-[#1F5F8B] shadow-md ring-1 ring-[#1F5F8B]"
                    : "bg-[#FBF7EF] border-[#D9CDB6]"
                } flex flex-col justify-between space-y-6`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-serif font-bold text-[#14263A]">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-[#435569] mt-0.5">{plan.subtitle}</p>
                    </div>
                    {plan.recommended ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B] bg-[#1F5F8B]/10 px-2.5 py-1 rounded-md">
                        Recommended
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-3xl sm:text-4xl font-serif font-bold text-[#14263A]">
                      {plan.priceMonthly}
                    </span>
                    <span className="text-xs text-[#435569] block mt-1">
                      or {plan.priceYearly} billed annually
                    </span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-[#D9CDB6] text-sm text-[#14263A]">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#1F5F8B] shrink-0 mt-0.5">
                          <CheckIcon />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4">
                  <Link
                    href={`/auth?mode=signup&plan=${plan.id}`}
                    className={
                      plan.highlight
                        ? "marketing-btn-primary w-full text-center"
                        : "marketing-btn-secondary w-full text-center"
                    }
                  >
                    Choose {plan.name}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. DATA HANDLING & PRIVACY PRINCIPLES */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="p-8 sm:p-12 rounded-2xl bg-[#FBF7EF] border border-[#D9CDB6] space-y-6 max-w-4xl mx-auto">
            <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
              {dataPrivacy.badge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-[#14263A]">
              {dataPrivacy.headline}
            </h2>
            <p className="text-base sm:text-lg text-[#435569] leading-relaxed max-w-[66ch]">
              {dataPrivacy.description}
            </p>
            <div>
              <Link
                href="/privacy"
                className="marketing-link text-[#1F5F8B] font-semibold flex items-center gap-1.5"
              >
                <span>{dataPrivacy.linkText}</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
