"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { useTranslation } from "@/lib/i18n";

export const FOUNDER_PROFILES = [
  {
    id: "amber-kumar-tiwary",
    initials: "AT",
    accentClass: "bg-sky/15 text-navy border-sky/30",
    dotClass: "bg-sky",
    linkedinUrl: "https://in.linkedin.com/in/amber-kumar-tiwary-074b8a2b0",
  },
  {
    id: "simran-kumari",
    initials: "SK",
    accentClass: "bg-accent/10 text-navy border-accent/25",
    dotClass: "bg-accent",
    linkedinUrl: "https://www.linkedin.com/in/simran-kumari-2aa755353/",
  },
  {
    id: "nikhil-choudhary",
    initials: "NC",
    accentClass: "bg-slate-100 text-navy border-slate-200",
    dotClass: "bg-navy",
    linkedinUrl: null,
  },
] as const;

export function FoundersSection({ showPageLink = true }: { showPageLink?: boolean }) {
  const { dict } = useTranslation();
  const f = dict.marketing.founders;

  const profiles = [
    {
      ...FOUNDER_PROFILES[0],
      name: f.amberName,
      role: f.amberRole,
      bio: f.amberBio,
    },
    {
      ...FOUNDER_PROFILES[1],
      name: f.simranName,
      role: f.simranRole,
      bio: f.simranBio,
    },
    {
      ...FOUNDER_PROFILES[2],
      name: f.nikhilName,
      role: f.nikhilRole,
      bio: f.nikhilBio,
    },
  ];

  return (
    <section
      aria-labelledby="founders-section-heading"
      className="max-w-[1240px] mx-auto px-4 sm:px-8"
    >
      <div className="border-t border-slate-200/80 pt-16 sm:pt-24 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-accent" />
              {f.badge}
            </span>
            <h2
              id="founders-section-heading"
              className="text-3xl sm:text-4xl font-bold text-ink tracking-tight"
            >
              {f.sectionTitle}
            </h2>
            <p className="text-base text-ink-soft leading-relaxed">
              {f.sectionSubtitle}
            </p>
          </div>
          {showPageLink ? (
            <Link
              href="/founder"
              className="marketing-link font-semibold text-ink flex items-center gap-1.5 shrink-0"
            >
              <span>{f.viewFoundersPage}</span>
              <ArrowRightIcon />
            </Link>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {profiles.map((person) => (
            <article
              key={person.id}
              className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div
                    aria-hidden="true"
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-lg font-bold tracking-tight shrink-0 ${person.accentClass}`}
                  >
                    {person.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-xl font-bold text-ink tracking-tight">
                      {person.name}
                    </h3>
                    <p className="text-sm font-semibold text-ink-soft flex items-center gap-2 mt-0.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${person.dotClass}`} />
                      <span>{person.role}</span>
                    </p>
                  </div>
                </div>
                <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
                  {person.bio}
                </p>
              </div>

              {person.linkedinUrl ? (
                <div className="pt-4 border-t border-slate-100">
                  <a
                    href={person.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent transition-colors"
                  >
                    <span>{f.linkedinLabel}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
