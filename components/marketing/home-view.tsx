"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { getMarketingContent } from "@/content/marketing";
import { useTranslation, setLanguageCookie, Language } from "@/lib/i18n";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";
import { CaregiverFeaturePill } from "@/components/marketing/floating-swatches";
import { FoundersSection } from "@/components/marketing/founders-section";

export function MarketingHomeView() {
  const { lang, dict } = useTranslation();
  const hv = dict.marketing.homeView;
  const pv = dict.marketing.previewScreens;
  const content = getMarketingContent(lang);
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
  } = content;

  return (
    <div className="space-y-24 sm:space-y-36 pb-28 overflow-hidden">
      {/* 1. HERO SECTION: Sky Blue ambient gradient + Clean Cloudy White + Floating visual cards */}
      <div className="relative bg-gradient-to-b from-sky-100/70 via-surface to-surface pt-12 sm:pt-20 pb-16 sm:pb-24 border-b border-line">
        {/* Ambient Sky Blue Radial Glow Effects */}
        <div
          aria-hidden="true"
          className="absolute top-10 right-1/4 w-[540px] h-[420px] bg-sky/16 blur-3xl rounded-full pointer-events-none animate-pulse-glow"
        />
        <div
          aria-hidden="true"
          className="absolute -top-10 left-10 w-[380px] h-[380px] bg-sky/12 blur-3xl rounded-full pointer-events-none"
        />

        <section className="relative max-w-[1240px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Headline, Copy, Primary CTA in Amber Red */}
            <div className="lg:col-span-6 space-y-6 z-10">
              {/* Category Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-bold text-ink">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span>{hv.platformPill}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-bold text-ink leading-[1.12] tracking-tight text-balance">
                {hero.headline}
              </h1>

              <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[54ch] text-pretty">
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

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://github.com/ambertiwary27/Neurovia/releases/latest/download/Neurovia.apk"
                  download="Neurovia.apk"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--card-border)] bg-white px-4 py-2 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
                >
                  <span>{hv.downloadAndroidApk}</span>
                </a>
                <a
                  href="https://github.com/ambertiwary27/Neurovia/releases/latest/download/Neurovia-macOS.dmg"
                  download="Neurovia-macOS.dmg"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--card-border)] bg-white px-4 py-2 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
                >
                  <span>{hv.downloadMacDmg}</span>
                </a>
              </div>

              {/* Trust Signal Line */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-soft font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky" />
                  <span>{hv.privateByDesign}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky" />
                  <span>{hv.nineLanguages}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  <span>{hv.oneTapSos}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Two-device hero screenshot showcase */}
            <div className="lg:col-span-6 hero-media-reveal relative">
              {/* Floating Feature Status Pill */}
              <div className="hidden sm:block absolute -top-4 right-2 sm:right-6 z-20 animate-float-slow">
                <CaregiverFeaturePill
                  title={hv.afternoonMedicineTitle}
                  subtitle={pv.recentItems[0] || hv.afternoonMedicineTitle}
                  status={dict.common.ok}
                />
              </div>

              {/* Clean Device Showcase Pair */}
              <div className="relative mx-auto flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 pt-4">
                {/* Device 1: Phone (Patient Today view) */}
                <div className="w-[240px] sm:w-[260px] shrink-0 z-10 transition-transform duration-300 hover:scale-[1.02]">
                  <Image
                    src="/screenshots/hero-patient-phone.png"
                    alt={hero.patientScreenAlt}
                    width={560}
                    height={1120}
                    priority
                    className="marketing-screenshot rounded-3xl shadow-xl shadow-slate-900/10"
                    sizes="(max-width: 640px) 240px, 260px"
                  />
                </div>

                {/* Device 2: Laptop (Caregiver Overview) */}
                <div className="w-full sm:w-[380px] lg:w-[420px] shrink-0 transition-transform duration-300 hover:scale-[1.01]">
                  <Image
                    src="/screenshots/hero-caregiver-laptop.png"
                    alt={hero.caregiverScreenAlt}
                    width={880}
                    height={560}
                    priority
                    className="marketing-screenshot rounded-2xl shadow-xl shadow-slate-900/10"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 380px, 420px"
                  />
                </div>
              </div>

              {/* Honest sample data caption with clean margin */}
              <p className="text-xs text-ink-soft text-center mt-8">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-accent" />
              {reminders.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {reminders.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {reminders.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-sky" />
              {activities.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {activities.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {activities.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent">
            <div className="overflow-hidden rounded-xl -mb-10 sm:-mb-14">
              <Image
                src="/screenshots/activities-feature.png"
                alt={activities.screenshotAlt}
                width={1600}
                height={772}
                className="marketing-screenshot w-full object-cover object-top"
                sizes="(max-width: 1240px) 100vw, 1240px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. FAMILY PHOTO AND VOICE VAULT */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="max-w-2xl space-y-4 mb-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-accent" />
              {vault.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {vault.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {vault.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-accent" />
              {safety.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {safety.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {safety.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-sky" />
              {careCircle.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {careCircle.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {careCircle.description}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent">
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
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-sky" />
              {languages.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
              {languages.headline}
            </h2>
            <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
              {languages.description}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
            {languages.list.map((l) => {
              const isSelected = l.code === lang;
              return (
                <button
                  type="button"
                  key={l.code}
                  onClick={() => {
                    setLanguageCookie(l.code as Language);
                  }}
                  className={`p-5 rounded-2xl text-center space-y-1.5 transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-sky-50 border-2 border-sky shadow-md -translate-y-0.5"
                      : "bg-white border border-slate-200 hover:border-sky hover:shadow-md hover:-translate-y-0.5"
                  } group`}
                  aria-pressed={isSelected}
                  aria-label={`${hv.selectLanguageLabel}: ${l.name}`}
                >
                  <div
                    className={`font-bold text-lg transition-colors ${
                      isSelected ? "text-sky-700 font-extrabold" : "text-ink group-hover:text-sky"
                    }`}
                  >
                    {"script" in l && l.script ? l.script : l.name}
                  </div>
                  <div className={`text-xs font-medium ${isSelected ? "text-sky-800 font-semibold" : "text-ink-soft"}`}>
                    {l.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. PRICING SUMMARY */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-slate-200/80 pt-16 sm:pt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-accent" />
                {pricingSummary.badge}
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
                {pricingSummary.headline}
              </h2>
              <p className="text-lg text-ink-soft leading-relaxed max-w-[64ch]">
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
                    ? "bg-white border-sky shadow-xl shadow-sky/10 ring-2 ring-sky/20"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                } flex flex-col justify-between space-y-6`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-ink">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-ink-soft mt-0.5">{plan.subtitle}</p>
                    </div>
                    {plan.recommended ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-ink bg-slate-100 px-3 py-1 rounded-full border border-slate-200 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky" />
                        {hv.recommended}
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-3xl sm:text-4xl font-bold text-ink">
                      {plan.priceMonthly}
                    </span>
                    <span className="text-xs text-ink-soft block mt-1">
                      {dict.common.or} {plan.priceYearly} {hv.billedAnnually}
                    </span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-slate-200 text-sm text-ink">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-sky shrink-0 mt-0.5">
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
                    {hv.choosePlan} {plan.name}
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
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-white via-white to-sky-50 border border-sky-200/80 shadow-md space-y-6 max-w-4xl mx-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-sky" />
              {dataPrivacy.badge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {dataPrivacy.headline}
            </h2>
            <p className="text-base sm:text-lg text-ink-soft leading-relaxed max-w-[66ch]">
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

      {/* 10. FOUNDERS & LEADERSHIP */}
      <FoundersSection />
    </div>
  );
}
