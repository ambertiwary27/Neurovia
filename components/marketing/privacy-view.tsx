"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { useTranslation } from "@/lib/i18n";

export function PrivacyPolicyView() {
  const { dict } = useTranslation();
  const p = dict.marketing.privacy;

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-[var(--card-border)]">
          <span className="w-2 h-2 rounded-full bg-sky" />
          {p.badge}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          {p.title}
        </h1>
        <p className="text-sm text-ink-soft">{p.updated}</p>
      </div>

      <div className="space-y-8 text-base text-ink leading-relaxed">
        {p.sections.map((sec) => (
          <section key={sec.heading} className="space-y-3">
            <h2 className="text-2xl font-bold text-ink tracking-tight">{sec.heading}</h2>
            {sec.paragraphs.map((para, i) => (
              <p key={i} className="text-ink-soft">
                {para}
              </p>
            ))}
            {sec.bullets && (
              <ul className="list-disc pl-6 space-y-2 text-ink-soft">
                {sec.bullets.map((b, i) => (
                  <li key={i}>
                    <strong className="text-ink">{b.lead}</strong> {b.text}
                  </li>
                ))}
              </ul>
            )}
            {sec.ordered && (
              <ol className="list-decimal pl-6 space-y-1.5 text-ink-soft">
                {sec.ordered.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>

      <div className="pt-8 border-t border-[var(--card-border)]">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold flex items-center gap-2"
        >
          <span>{p.returnHome}</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
