"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { useTranslation } from "@/lib/i18n";

export function RefundPolicyView() {
  const { dict } = useTranslation();
  const r = dict.marketing.refundPolicy;

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-[var(--card-border)]">
          <span className="w-2 h-2 rounded-full bg-sky" />
          {r.badge}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          {r.title}
        </h1>
        <p className="text-sm text-ink-soft">{r.updated}</p>
      </div>

      <div className="space-y-8 text-base text-ink leading-relaxed">
        {r.sections.map((sec, idx) => (
          <section key={sec.heading} className="space-y-3">
            <h2 className="text-2xl font-bold text-ink tracking-tight">{sec.heading}</h2>
            {sec.paragraphs.map((para, i) => (
              <p key={i} className="text-ink-soft">
                {para}
              </p>
            ))}
            {idx === 2 && (
              <p className="text-ink-soft">
                {r.contactEmailNote}{" "}
                <a
                  href="mailto:support@neurovia.care"
                  className="font-bold text-accent underline hover:text-accent-hover"
                >
                  support@neurovia.care
                </a>
              </p>
            )}
          </section>
        ))}
      </div>

      <div className="pt-8 border-t border-[var(--card-border)]">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold flex items-center gap-2"
        >
          <span>{r.returnHome}</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
