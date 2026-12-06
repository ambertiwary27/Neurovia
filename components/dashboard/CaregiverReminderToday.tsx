"use client";

import React from "react";
import { CheckCircle2, Clock, AlertTriangle, Circle } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  summarizeReminderEvents,
  type ReminderEventRow,
  type ReminderRow,
} from "@/lib/reminders/events";

interface CaregiverReminderTodayProps {
  reminders: ReminderRow[];
  events: ReminderEventRow[];
  timeZone?: string;
}

export function CaregiverReminderToday({
  reminders,
  events,
  timeZone,
}: CaregiverReminderTodayProps) {
  const { dict, formatTime } = useTranslation();
  const r = dict.dashboard.reminderFlow;
  const { todayItems, sevenDayCounts } = summarizeReminderEvents(
    reminders,
    events,
    new Date(),
    timeZone
  );

  const statusMeta = {
    done: { label: r.statusDone, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
    snoozed: { label: r.statusSnoozed, icon: Clock, cls: "bg-amber-50 text-amber-800 border-amber-200" },
    missed: { label: r.statusMissed, icon: AlertTriangle, cls: "bg-rose-50 text-rose-800 border-rose-200" },
    pending: { label: r.statusPending, icon: Circle, cls: "bg-slate-50 text-ink-soft border-[var(--line)]" },
  };

  return (
    <section
      aria-labelledby="caregiver-today-reminders-heading"
      className="bg-white dark:bg-slate-900 border border-[var(--line)] dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 id="caregiver-today-reminders-heading" className="text-lg font-bold text-ink dark:text-slate-100">
          {r.todayTitle}
        </h3>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            {r.sevenDayDone}: {sevenDayCounts.done}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {r.sevenDaySnoozed}: {sevenDayCounts.snoozed}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
            {r.sevenDayMissed}: {sevenDayCounts.missed}
          </span>
        </div>
      </div>

      {todayItems.length === 0 ? (
        <p className="text-sm text-ink-soft dark:text-slate-400">{r.noTodayReminders}</p>
      ) : (
        <ul className="space-y-2">
          {todayItems.map((item) => {
            const meta = statusMeta[item.status];
            const Icon = meta.icon;
            return (
              <li
                key={item.id}
                className="p-3.5 rounded-2xl border border-[var(--line)] dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <strong className="text-sm text-ink dark:text-slate-100 block">{item.title}</strong>
                  <span className="text-xs text-ink-soft dark:text-slate-400">
                    {formatTime(item.due_at)}
                    {item.acted_at ? ` · ${r.actedAtLabel} ${formatTime(item.acted_at)}` : ""}
                  </span>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${meta.cls}`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span>{meta.label}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
