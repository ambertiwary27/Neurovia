import React from "react";
import Image from "next/image";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";
import {
  FloatingColorSwatches,
  CaregiverFeaturePill,
} from "@/components/marketing/floating-swatches";

export const metadata = {
  title: "Neurovia — Cognitive Care Platform",
  description:
    "Memory care feels lighter when you're together. Simple daily reminders, gentle memory exercises, and location safety for family caregivers.",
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
    <div className="space-y-24 sm:space-y-36 pb-28 overflow-hidden">
      {/* 1. HERO SECTION: Sky Blue ambient gradient + Clean Cloudy White + Floating visual cards */}
      <div className="relative bg-gradient-to-b from-[#EBF5FF] via-[#F4F9FE] to-[#FDFDFE] pt-12 sm:pt-20 pb-16 sm:pb-24 border-b border-slate-200/60">
        {/* Ambient Sky Blue Radial Glow Effects */}
        <div
          aria-hidden="true"
          className="absolute top-10 right-1/4 w-[500px] h-[400px] bg-[#0099FF]/12 blur-3xl rounded-full pointer-events-none animate-pulse-glow"
        />
        <div
          aria-hidden="true"
          className="absolute -top-10 left-10 w-[350px] h-[350px] bg-[#0099FF]/8 blur-3xl rounded-full pointer-events-none"
        />

        <section className="relative max-w-[1240px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Headline, Copy, Primary CTA in Amber Red */}
            <div className="lg:col-span-6 space-y-6 z-10">
              {/* Category Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-bold text-[#0F172A]">
                <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
                <span>Cognitive Care Platform</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-bold text-[#0F172A] leading-[1.12] tracking-tight">
                {hero.headline}
              </h1>

              <p className="text-lg sm:text-xl text-[#475569] leading-relaxed max-w-[54ch]">
                {hero.subheadline}
              </p>

              {/* Action Group: Amber Red Primary Button + Outline Link */}
              <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
                <Link
                  href="/auth?mode=signup"
                  className="marketing-btn-primary"
                >
                  {hero.primaryCta}
                </Link>
                <Link
                  href="/overview"
                  className="marketing-link flex items-center gap-2 px-2"
                >
                  <span>{hero.secondaryCta}</span>
                  <ArrowRightIcon />
                </Link>
              </div>

              {/* Trust Signal Line */}
              <div className="pt-2 flex items-center gap-6 text-xs text-[#475569] font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" />
                  <span>Private by design</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" />
                  <span>North East India languages</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8250E]" />
                  <span>1-Tap Family SOS</span>
                </div>
              </div>
            </div>

            {/* Right Column: Two-device hero screenshot showcase with floating cards */}
            <div className="lg:col-span-6 hero-media-reveal relative">
              {/* Floating Color Swatches (Inspired by the Reel) */}
              <div className="hidden xl:block absolute -top-8 -right-4 z-20">
                <FloatingColorSwatches />
              </div>

              {/* Floating Feature Status Pill */}
              <div className="hidden sm:block absolute -bottom-6 left-6 z-20 animate-float-slow">
                <CaregiverFeaturePill
                  title="Afternoon Medicine"
                  subtitle="Confirmed by Maa at 2:15 PM"
                  status="Synced"
                />
              </div>

              {/* Device Showcase Pair */}
              <div className="relative mx-auto flex flex-col sm:flex-row items-center justify-center gap-4 lg:gap-6">
                {/* Device 1: Phone (Patient Today view) */}
                <div className="w-[260px] sm:w-[280px] shrink-0 z-10 transition-transform duration-300 hover:scale-[1.02]">
                  <Image
                    src="/screenshots/hero-patient-phone.png"
                    alt={hero.patientScreenAlt}
                    width={560}
                    height={1120}
                    priority
                    className="marketing-screenshot rounded-3xl"
                    sizes="(max-width: 640px) 260px, 280px"
                  />
                </div>

                {/* Device 2: Laptop (Caregiver Overview) */}
                <div className="w-full sm:w-[380px] lg:w-[440px] shrink-0 sm:-ml-12 lg:-ml-16 mt-4 sm:mt-12 transition-transform duration-300 hover:scale-[1.01]">
                  <Image
                    src="/screenshots/hero-caregiver-laptop.png"
                    alt={hero.caregiverScreenAlt}
                    width={880}
                    height={560}
                    priority
                    className="marketing-screenshot rounded-2xl"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 380px, 440px"
                  />
                </div>
              </div>

              {/* Honest sample data caption */}
              <p className="text-xs text-[#64748B] text-center mt-6">
                {hero.caption}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 2. DAILY REMINDERS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="pt-8">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
              {reminders.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {reminders.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {reminders.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
              {activities.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {activities.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {activities.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
              {vault.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {vault.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {vault.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
              {safety.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {safety.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {safety.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
              {careCircle.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {careCircle.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {careCircle.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
              {languages.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
              {languages.headline}
            </h2>
            <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
              {languages.description}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
            {languages.list.map((lang) => (
              <div
                key={lang.code}
                className="p-5 bg-white border border-slate-200 rounded-2xl text-center space-y-1.5 transition-all duration-200 hover:border-[#0099FF] hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div className="font-bold text-lg text-[#0F172A] group-hover:text-[#0099FF] transition-colors">
                  {"script" in lang ? lang.script : lang.name}
                </div>
                <div className="text-xs font-medium text-[#475569]">
                  {lang.name}
                </div>
                {"region" in lang && lang.region ? (
                  <div className="text-[10px] text-[#0F172A] font-bold bg-slate-100 px-2 py-0.5 rounded-full inline-block border border-slate-200">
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
                {pricingSummary.badge}
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
                {pricingSummary.headline}
              </h2>
              <p className="text-lg text-[#475569] leading-relaxed max-w-[64ch]">
                {pricingSummary.description}
              </p>
            </div>

            <Link
              href="/pricing"
              className="marketing-link flex items-center gap-2 shrink-0 px-2"
            >
              <span>{pricingSummary.cta}</span>
              <ArrowRightIcon />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-4xl mx-auto">
            {pricingSummary.plans.map((plan) => (
              <div
                key={plan.id}
                className={`p-6 sm:p-8 rounded-3xl border transition-all duration-300 ${
                  plan.highlight
                    ? "bg-white border-[#0099FF] shadow-xl shadow-[#0099FF]/10 ring-2 ring-[#0099FF]/20"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                } flex flex-col justify-between space-y-6`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-[#0F172A]">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-[#475569] mt-0.5">{plan.subtitle}</p>
                    </div>
                    {plan.recommended ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A] bg-slate-100 px-3 py-1 rounded-full border border-slate-200 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
                        Recommended
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-3xl sm:text-4xl font-bold text-[#0F172A]">
                      {plan.priceMonthly}
                    </span>
                    <span className="text-xs text-[#64748B] block mt-1">
                      or {plan.priceYearly} billed annually
                    </span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-slate-200 text-sm text-[#0F172A]">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-[#0099FF] shrink-0 mt-0.5">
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
                        : "marketing-btn-outline w-full text-center"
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
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-white via-white to-[#F0F8FF] border border-[#BAE6FD]/80 shadow-md space-y-6 max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
              {dataPrivacy.badge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {dataPrivacy.headline}
            </h2>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-[66ch]">
              {dataPrivacy.description}
            </p>
            <div>
              <Link
                href="/privacy"
                className="marketing-link flex items-center gap-2"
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
