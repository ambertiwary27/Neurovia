"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, Trash2, CheckCircle2, ArrowLeft } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function DeleteAccountView() {
  const { dict } = useTranslation();
  const d = dict.marketing.deleteAccount;

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 px-3.5 py-1.5 rounded-full border border-rose-200">
          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
          {d.badge}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          {d.title}
        </h1>
        <p className="text-sm text-ink-soft">{d.subtitle}</p>
      </div>

      <div className="space-y-8 text-base text-ink leading-relaxed">
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 space-y-3">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            {d.bannerTitle}
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">{d.bannerDesc}</p>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">{d.sec1Title}</h2>
          <p className="text-ink-soft">{d.sec1Intro}</p>
          <ol className="list-decimal pl-6 space-y-2 text-ink-soft">
            {d.sec1Steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 px-4 py-2.5 rounded-xl transition"
            >
              <span>{d.goToSettingsBtn}</span>
            </Link>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">{d.sec2Title}</h2>
          <p className="text-ink-soft">{d.sec2Intro}</p>
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 space-y-3 shadow-xs">
            <div className="space-y-1">
              <span className="text-xs font-bold text-sky uppercase tracking-wide">{d.deskEmailLabel}</span>
              <p className="text-lg font-bold text-ink">
                <a
                  href="mailto:privacy@neurovia.care?subject=Account%20Deletion%20Request"
                  className="text-accent underline hover:text-accent-hover"
                >
                  privacy@neurovia.care
                </a>
              </p>
            </div>
            <p className="text-sm text-ink-soft">{d.sec2Note}</p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">{d.sec3Title}</h2>
          <p className="text-ink-soft">{d.sec3Intro}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {d.dataCategories.map((cat) => (
              <div
                key={cat.label}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{cat.label}</strong> {cat.desc}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">{d.sec4Title}</h2>
          <p className="text-ink-soft">{d.sec4Desc}</p>
        </section>
      </div>

      <div className="pt-8 border-t border-[var(--card-border)] dark:border-slate-800 flex items-center justify-between">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{d.returnHome}</span>
        </Link>
        <Link
          href="/privacy"
          className="text-sm font-semibold text-ink-soft hover:text-ink underline"
        >
          {dict.marketing.footer.privacyLink}
        </Link>
      </div>
    </div>
  );
}
