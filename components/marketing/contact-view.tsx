"use client";

import React from "react";
import Link from "next/link";
import { Mail, Clock, ShieldCheck } from "lucide-react";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { useTranslation } from "@/lib/i18n";

export function ContactView() {
  const { dict } = useTranslation();
  const c = dict.marketing.contact;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-14">
      <div className="space-y-4 max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
          <span className="w-2 h-2 rounded-full bg-sky" />
          {c.badge}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          {c.title}
        </h1>
        <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
          {c.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {c.cards.map((card) => (
          <div
            key={card.emailLabel}
            className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky flex items-center justify-center border border-sky-100">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-ink">{card.title}</h2>
              <p className="text-sm text-ink-soft leading-relaxed">{card.description}</p>
            </div>
            <a
              href={`mailto:${card.emailLabel}`}
              className="text-sm font-bold text-sky hover:underline break-all pt-2 inline-block"
            >
              {card.emailLabel}
            </a>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-sky-50/60 border border-sky-200/70 space-y-2">
          <div className="flex items-center gap-2 text-ink font-bold text-sm">
            <Clock className="w-4 h-4 text-sky" />
            <span>{c.responseNotice}</span>
          </div>
        </div>
        <div className="p-6 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-rose-600" />
            <span>{c.emergencyTitle}</span>
          </div>
          <p className="text-xs text-rose-900/80 leading-relaxed">{c.emergencyDesc}</p>
        </div>
      </div>

      <div className="pt-8 border-t border-[var(--card-border)]">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold inline-flex items-center gap-2"
        >
          <span>{c.returnHome}</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
