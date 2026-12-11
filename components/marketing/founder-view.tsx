"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { FoundersSection } from "@/components/marketing/founders-section";
import { useTranslation } from "@/lib/i18n";

export function FounderView() {
  const { dict } = useTranslation();
  const f = dict.marketing.founders;

  return (
    <div className="space-y-16 sm:space-y-24 pb-28">
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
            <span className="w-2 h-2 rounded-full bg-accent" />
            {f.pageBadge}
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
            {f.pageTitle}
          </h1>
          <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[62ch]">
            {f.pageSubtitle}
          </p>
        </div>
      </section>

      <FoundersSection showPageLink={false} />

      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-white via-white to-sky-50 border border-sky-200/80 shadow-md space-y-6 max-w-4xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            {f.missionTitle}
          </h2>
          <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
            {f.missionBody}
          </p>
          <div className="flex flex-wrap items-center gap-6 pt-2">
            <Link
              href="/"
              className="marketing-link font-semibold text-ink flex items-center gap-1.5"
            >
              <span>{f.backHome}</span>
              <ArrowRightIcon />
            </Link>
            <Link
              href="/overview"
              className="marketing-link font-semibold text-ink flex items-center gap-1.5"
            >
              <span>{f.backOverview}</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
