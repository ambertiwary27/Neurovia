"use client";

import React from "react";
import { Mic, AlertCircle, CheckCircle, Volume2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

type Props = {
  analyses?: Array<{
    id?: number;
    transcript: string;
    duration_ms: number;
    words_per_minute: number;
    hesitation_count: number;
    repetition_count: number;
    filler_word_count: number;
    unique_word_ratio: number;
    avg_sentence_length: number;
    sentiment_score: number;
    created_at: string;
  }>;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
};

export function SpeechInsightsCard({
  analyses = [],
  patientName = "Patient",
}: Props) {
  const { dict, interpolate, formatDate } = useTranslation();
  const sp = dict.dashboard.speech;
  const latest = analyses[0];

  if (!latest) {
    return (
      <div className="p-6 bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl text-center space-y-2">
        <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center mx-auto">
          <Mic className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          {sp.emptyTitle}
        </h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          {sp.emptyDesc}
        </p>
      </div>
    );
  }

  const wpm = Number(latest.words_per_minute) || 120;
  const hesitations = Number(latest.hesitation_count) || 0;
  const ttr = Math.round((Number(latest.unique_word_ratio) || 0.8) * 100);
  const isFlagged = wpm < 85 || hesitations >= 3;

  return (
    <section className="bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-bold tracking-wider uppercase">
            <Mic className="w-4 h-4" />
            <span>{sp.eyebrow}</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {sp.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {interpolate(sp.subtitleWithName, { name: patientName })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isFlagged ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <AlertCircle className="w-3.5 h-3.5" /> {sp.flaggedBadge}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle className="w-3.5 h-3.5" /> {sp.fluentBadge}
            </span>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--card-border)] dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sp.tempoLabel}</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{wpm} {sp.wpmUnit}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {wpm >= 110 ? sp.normalPace : sp.slowerTempo}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--card-border)] dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sp.hesitationsLabel}</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{hesitations} {sp.pausesUnit}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {hesitations === 0 ? sp.zeroStutter : `${hesitations} ${sp.vocalGapsSuffix}`}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--card-border)] dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sp.diversityLabel}</div>
          <div className="text-lg font-black text-teal-600 dark:text-teal-400 mt-0.5">{ttr}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{sp.uniqueVocabDesc}</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--card-border)] dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sp.recordedAudioLabel}</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {Math.round(latest.duration_ms / 1000)}s
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {formatDate(latest.created_at)}
          </div>
        </div>
      </div>

      {/* Transcript Sample */}
      <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/70 dark:border-teal-900/50 space-y-1">
        <div className="text-[11px] font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5 uppercase tracking-wide">
          <Volume2 className="w-3.5 h-3.5" /> {sp.transcriptTitle}
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 italic">
          &ldquo;{latest.transcript.slice(0, 180)}{latest.transcript.length > 180 ? "…" : ""}&rdquo;
        </p>
      </div>
    </section>
  );
}
