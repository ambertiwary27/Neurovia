"use client";

import React from "react";
import { CalendarCheck2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  buildEveningSummary,
  formatEveningSummaryText,
} from "@/lib/reminders/evening-summary";
import type { ReminderEventRow, ReminderRow } from "@/lib/reminders/events";

interface CaregiverEveningSummaryProps {
  reminders: ReminderRow[];
  reminderEvents: ReminderEventRow[];
  sessions: Array<{ completed_at?: string }>;
  safetyAlerts: Array<{ created_at?: string; kind?: string }>;
  caregiverCheckinMood?: number | null;
  timeZone?: string;
}

export function CaregiverEveningSummary({
  reminders,
  reminderEvents,
  sessions,
  safetyAlerts,
  caregiverCheckinMood,
  timeZone,
}: CaregiverEveningSummaryProps) {
  const { dict } = useTranslation();
  const s = dict.dashboard.eveningSummary;
  const stats = buildEveningSummary({
    reminders,
    reminderEvents,
    sessions,
    safetyAlerts,
    caregiverCheckinMood,
    timeZone,
  });

  const summaryText = stats.hasAnyData ? formatEveningSummaryText(stats) : s.emptyDay;

  return (
    <section
      aria-labelledby="evening-summary-heading"
      className="bg-white dark:bg-slate-900 border border-[var(--line)] dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-3"
    >
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 flex items-center justify-center border border-[var(--line)] dark:border-slate-700 shrink-0">
          <CalendarCheck2 className="w-4 h-4" />
        </div>
        <div>
          <h3 id="evening-summary-heading" className="text-lg font-bold text-ink dark:text-slate-100">
            {s.title}
          </h3>
          <p className="text-xs text-ink-soft dark:text-slate-400">{s.subtitle}</p>
        </div>
      </div>

      <p className="text-sm text-ink dark:text-slate-200 leading-relaxed">{summaryText}</p>

      {stats.caregiverMood !== null && (
        <p className="text-xs text-ink-soft dark:text-slate-400 pt-2 border-t border-[var(--line)] dark:border-slate-800">
          {s.privateMoodPrefix}: {stats.caregiverMood}/5
        </p>
      )}
    </section>
  );
}
