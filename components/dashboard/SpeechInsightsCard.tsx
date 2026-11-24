"use client";

import React from "react";
import { Mic, Activity, AlertCircle, CheckCircle, Sparkles, Volume2, Clock } from "lucide-react";
import type { SpeechAnalysisResult } from "@/lib/services/speechAnalysisService";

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
  language = "en",
  t = {},
}: Props) {
  const latest = analyses[0];

  if (!latest) {
    return (
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-2">
        <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center mx-auto">
          <Mic className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
          Acoustic & Speech Pattern Biomarkers
        </h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Natural verbal interactions with the Neurovia Voice Assistant will automatically analyze speech tempo, hesitations, and linguistic diversity.
        </p>
      </div>
    );
  }

  const wpm = Number(latest.words_per_minute) || 120;
  const hesitations = Number(latest.hesitation_count) || 0;
  const ttr = Math.round((Number(latest.unique_word_ratio) || 0.8) * 100);
  const isFlagged = wpm < 85 || hesitations >= 3;

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-bold tracking-wider uppercase">
            <Mic className="w-4 h-4" />
            <span>Voice & Speech Biomarkers</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            Speech Fluency & Articulation Analysis
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Non-invasive linguistic monitoring captured during voice interactions with {patientName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isFlagged ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <AlertCircle className="w-3.5 h-3.5" /> Word-Finding Pauses
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle className="w-3.5 h-3.5" /> Fluent & Articulate
            </span>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tempo (Speed)</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{wpm} WPM</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {wpm >= 110 ? "Normal Pace" : "Slower Tempo"}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hesitations</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{hesitations} pauses</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {hesitations === 0 ? "Zero Stutter" : `${hesitations} vocal gaps`}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lexical Diversity</div>
          <div className="text-lg font-black text-teal-600 dark:text-teal-400 mt-0.5">{ttr}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Unique vocabulary</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recorded Audio</div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {Math.round(latest.duration_ms / 1000)}s
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {new Date(latest.created_at).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Transcript Sample */}
      <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/70 dark:border-teal-900/50 space-y-1">
        <div className="text-[11px] font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5 uppercase tracking-wide">
          <Volume2 className="w-3.5 h-3.5" /> Spoken Transcript Sample
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 italic">
          &ldquo;{latest.transcript.slice(0, 180)}{latest.transcript.length > 180 ? "…" : ""}&rdquo;
        </p>
      </div>
    </section>
  );
}
