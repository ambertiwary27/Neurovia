"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";
import {
  Gamepad2,
  HeartHandshake,
  MapPin,
  BarChart3,
  Mic,
  Stethoscope,
  ShieldCheck,
  Cpu,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";

const STEP_SCREENSHOTS = [
  "/screenshots/hero-patient-phone.png",
  "/screenshots/reminders-feature.png",
  "/screenshots/safety-feature.png",
  "/screenshots/circle-feature.png",
];

const CAPABILITY_ICONS = [
  Gamepad2,
  HeartHandshake,
  MapPin,
  BarChart3,
  Mic,
  Stethoscope,
];

export function OverviewView() {
  const { dict } = useTranslation();
  const o = dict.marketing.overview;

  return (
    <div className="space-y-20 sm:space-y-28 pb-28">
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
            <span className="w-2 h-2 rounded-full bg-sky" />
            {o.badge}
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
            {o.heroTitle}
          </h1>
          <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[62ch]">
            {o.heroSubtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-24 sm:space-y-32">
        {o.steps.map((step, idx) => {
          const isEven = idx % 2 === 1;
          return (
            <div
              key={step.number}
              className={`border-t border-[var(--card-border)] pt-16 sm:pt-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center ${
                isEven ? "lg:grid-flow-dense" : ""
              }`}
            >
              <div
                className={`space-y-6 ${
                  isEven ? "lg:col-span-6 lg:col-start-7" : "lg:col-span-6"
                }`}
              >
                <span className="text-xs font-mono font-bold text-ink px-3 py-1 rounded-full bg-sky-50 border border-sky-100">
                  {o.stepPrefix} {step.number}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                  {step.title}
                </h2>
                <p className="text-base text-ink-soft leading-relaxed">
                  {step.description}
                </p>
                <ul className="space-y-2.5 pt-2">
                  {step.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2.5 text-sm text-ink">
                      <span className="text-sky shrink-0 mt-0.5">
                        <CheckIcon />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className={`relative ${
                  isEven ? "lg:col-span-6 lg:col-start-1" : "lg:col-span-6"
                }`}
              >
                <div className="relative rounded-2xl overflow-hidden shadow-lg border border-[var(--card-border)] bg-white">
                  <Image
                    src={STEP_SCREENSHOTS[idx] || STEP_SCREENSHOTS[0]}
                    alt={step.screenshotAlt}
                    width={640}
                    height={400}
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-[var(--card-border)] pt-20 sm:pt-28 space-y-12">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
            <Sparkles className="w-3.5 h-3.5 text-sky" />
            {o.capabilitiesEyebrow}
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
            {o.capabilitiesTitle}
          </h2>
          <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
            {o.capabilitiesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {o.capabilities.map((cap, i) => {
            const Icon = CAPABILITY_ICONS[i] || Gamepad2;
            return (
              <div
                key={cap.title}
                className="p-6 sm:p-7 rounded-3xl bg-surface border border-line hover:border-sky hover:shadow-card transition-all duration-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky flex items-center justify-center border border-line">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-ink bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
                      {cap.badge}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-sky block">{cap.subtitle}</span>
                    <h3 className="text-xl font-bold text-ink mt-1">{cap.title}</h3>
                  </div>
                  <p className="text-sm text-ink-soft leading-relaxed">{cap.description}</p>
                </div>

                <ul className="space-y-2 pt-3 border-t border-line/60 text-xs text-ink-soft">
                  {cap.points.map((pt, j) => (
                    <li key={j} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-[var(--card-border)] pt-20 sm:pt-28">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-surface via-surface to-sky-50 border border-sky-200/80 shadow-sm space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-100 px-3 py-1 rounded-full border border-sky-200">
              <BarChart3 className="w-3.5 h-3.5 text-ink" />
              {o.methodologyBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {o.methodologyTitle}
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              {o.methodologyDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {o.methodologyCards.map((card) => (
              <div key={card.title} className="p-5 rounded-2xl bg-surface border border-line space-y-2">
                <strong className="text-ink font-bold text-sm block">{card.title}</strong>
                <p className="text-xs text-ink-soft leading-relaxed">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-[var(--card-border)] pt-20 sm:pt-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
              <ShieldCheck className="w-3.5 h-3.5 text-sky" />
              {o.privacyBadge}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {o.privacyTitle}
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">{o.privacyDesc}</p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-semibold text-ink">
              {o.privacyPills.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-line"
                >
                  <CheckIcon /> {pill}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-3xl bg-surface border border-line space-y-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Cpu className="w-5 h-5 text-sky" />
              <strong className="text-ink font-bold text-sm">{o.techTitle}</strong>
            </div>
            <ul className="space-y-2 text-xs text-ink-soft divide-y divide-line/60">
              {o.techRows.map((row) => (
                <li key={row.label} className="pt-2 flex justify-between gap-2">
                  <span>{row.label}</span>
                  <strong className="text-ink text-right">{row.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 pt-6">
        <div className="p-8 sm:p-12 rounded-3xl bg-sky-50 border border-sky-200 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">{o.ctaTitle}</h2>
          <p className="text-base text-ink-soft max-w-xl mx-auto">{o.ctaSubtitle}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link href="/auth?mode=signup" className="marketing-btn-primary">
              {o.ctaPrimary}
            </Link>
            <Link
              href="/pricing"
              className="marketing-link font-semibold text-ink flex items-center gap-1.5"
            >
              <span>{o.ctaSecondary}</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
