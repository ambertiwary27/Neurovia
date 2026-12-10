"use client";

import React, { useState } from "react";
import { BellRing, Check, Clock } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { ReminderRow } from "@/lib/reminders/events";

interface DueReminderCardProps {
  reminder: ReminderRow;
  onConfirm: (id: number, status: "done" | "snoozed") => Promise<void>;
}

export function DueReminderCard({ reminder, onConfirm }: DueReminderCardProps) {
  const { dict, formatTime } = useTranslation();
  const r = dict.dashboard.reminderFlow;
  const [busy, setBusy] = useState<"done" | "snoozed" | null>(null);
  const [error, setError] = useState("");

  const handleAction = async (status: "done" | "snoozed") => {
    setBusy(status);
    setError("");
    try {
      await onConfirm(reminder.id, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.errors.somethingWentWrong);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section
      aria-labelledby="due-reminder-heading"
      className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-[var(--accent)] shadow-md space-y-4 mb-6"
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[var(--accent)] flex items-center justify-center shrink-0">
          <BellRing className="w-6 h-6" />
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)] block">
            {r.dueNowLabel} · {formatTime(reminder.due_at)}
          </span>
          <h3 id="due-reminder-heading" className="text-xl sm:text-2xl font-bold text-ink dark:text-slate-100 mt-0.5 break-words">
            {reminder.title}
          </h3>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => handleAction("done")}
          className="min-h-[52px] px-5 py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-base font-bold flex items-center justify-center gap-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer"
        >
          <Check className="w-5 h-5" />
          <span>{busy === "done" ? r.savingBtn : r.doneBtn}</span>
        </button>

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => handleAction("snoozed")}
          className="min-h-[52px] px-5 py-3 rounded-2xl border border-[var(--control-border)] bg-[var(--surface)] dark:bg-slate-800 hover:bg-slate-50 disabled:opacity-60 text-ink dark:text-slate-100 text-base font-semibold flex items-center justify-center gap-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer"
        >
          <Clock className="w-5 h-5" />
          <span>{busy === "snoozed" ? r.savingBtn : r.snoozeBtn}</span>
        </button>
      </div>
    </section>
  );
}
