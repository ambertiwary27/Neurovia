"use client";

import React, { useState } from "react";
import { Heart, CheckCircle2, AlertCircle } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  CHECKIN_ALLOWED_TAGS,
  hasThreeConsecutiveLowDays,
  type CaregiverCheckinRecord,
  type CheckinTag,
} from "@/lib/checkins";

interface CaregiverCheckInProps {
  checkins: CaregiverCheckinRecord[];
  onSave: (payload: { mood: number; tags: CheckinTag[]; note: string }) => Promise<void>;
  onOpenBurnout?: () => void;
}

export function CaregiverCheckIn({
  checkins,
  onSave,
  onOpenBurnout,
}: CaregiverCheckInProps) {
  const { dict, formatDate } = useTranslation();
  const c = dict.dashboard.caregiverCheckIn;
  const [mood, setMood] = useState<number | null>(null);
  const [tags, setTags] = useState<CheckinTag[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const recentSeven = checkins.slice(0, 7);
  const showLowDaysBanner = hasThreeConsecutiveLowDays(checkins);

  const toggleTag = (tag: CheckinTag) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 8 ? [...prev, tag] : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    if (!mood) {
      setError(c.selectMoodError);
      return;
    }
    setSaving(true);
    try {
      await onSave({ mood, tags, note: note.trim().slice(0, 500) });
      setMood(null);
      setTags([]);
      setNote("");
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save check-in.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="caregiver-checkin-heading"
      className="bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 flex items-center justify-center border border-[var(--card-border)] dark:border-slate-700 shrink-0">
          <Heart className="w-5 h-5" />
        </div>
        <div>
          <h3 id="caregiver-checkin-heading" className="text-lg font-bold text-ink dark:text-slate-100">
            {c.heading}
          </h3>
          <p className="text-xs text-ink-soft dark:text-slate-400 mt-0.5">{c.subtitle}</p>
        </div>
      </div>

      {showLowDaysBanner && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-950 dark:text-amber-200 leading-relaxed">{c.lowDaysNotice}</p>
          {onOpenBurnout && (
            <button
              type="button"
              onClick={onOpenBurnout}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer"
            >
              {c.openBurnoutLink}
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-ink dark:text-slate-200">{c.moodLabel}</legend>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {c.moods.map((label, idx) => {
              const value = idx + 1;
              const selected = mood === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setMood(value);
                    setError(null);
                    setSavedNotice(false);
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer ${
                    selected
                      ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs"
                      : "bg-[var(--surface)] dark:bg-slate-800 text-ink dark:text-slate-200 border-[var(--card-border)] dark:border-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {value}. {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-2">
          <span className="text-xs font-bold text-ink dark:text-slate-200 block">{c.tagsLabel}</span>
          <div className="flex flex-wrap gap-2">
            {CHECKIN_ALLOWED_TAGS.map((tag) => {
              const active = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer ${
                    active
                      ? "bg-sky-700 text-white border-sky-700"
                      : "bg-slate-50 dark:bg-slate-800 text-ink dark:text-slate-200 border-[var(--card-border)] dark:border-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {c.tags[tag]}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-ink dark:text-slate-200 block">{c.noteLabel}</span>
          <textarea
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={c.notePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] dark:border-slate-700 bg-[var(--surface)] dark:bg-slate-800 text-sm text-ink dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="flex items-center gap-2 p-3 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{c.savedMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] cursor-pointer"
        >
          {saving ? c.savingBtn : c.saveBtn}
        </button>
      </form>

      {recentSeven.length > 0 && (
        <div className="pt-4 border-t border-[var(--card-border)] dark:border-slate-800 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft dark:text-slate-400">
            {c.recentTitle}
          </h4>
          <ul className="space-y-2">
            {recentSeven.map((item) => (
              <li
                key={item.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--card-border)] dark:border-slate-700 text-xs flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-ink dark:text-slate-100">
                    {item.mood}/5 — {c.moods[item.mood - 1] || c.moods[2]}
                  </strong>
                  <span className="text-[11px] text-ink-soft dark:text-slate-400">
                    {formatDate(item.created_at)}
                  </span>
                </div>
                {Array.isArray(item.tags) && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[var(--card-border)] dark:border-slate-700 text-[11px]"
                      >
                        {c.tags[t as CheckinTag] || t}
                      </span>
                    ))}
                  </div>
                )}
                {item.note && <p className="text-ink-soft dark:text-slate-300">{item.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
