"use client";

import React, { useState } from "react";
import { Heart, ShieldAlert, Sparkles, ChevronRight, ChevronLeft, UserCheck, BarChart2 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useTranslation } from "@/lib/i18n";

export type BurnoutRecord = {
  id?: number;
  total_score: number;
  risk_level: string; // "low" | "mild" | "moderate" | "severe"
  responses: number[];
  created_at: string;
};

type Props = {
  assessments?: BurnoutRecord[];
  onSave?: (totalScore: number, riskLevel: string, responses: number[]) => Promise<void>;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
};

export function CaregiverBurnoutAssessment({
  assessments = [],
  onSave,
  patientName = "Patient",
}: Props) {
  const { dict, interpolate, formatDate } = useTranslation();
  const b = dict.dashboard.burnout;
  const ZBI_QUESTIONS = b.questions;
  const LIKERT_OPTIONS = b.likert.map((label, idx) => ({ label, score: idx }));

  const [isTakingTest, setIsTakingTest] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>(new Array(12).fill(-1));
  const [saving, setSaving] = useState(false);
  const [completedResult, setCompletedResult] = useState<{ score: number; level: string } | null>(null);

  const latestAssessment = assessments[0];

  const handleSelectOption = (score: number) => {
    const updated = [...answers];
    updated[currentStep] = score;
    setAnswers(updated);

    if (currentStep < ZBI_QUESTIONS.length - 1) {
      setTimeout(() => {
        setCurrentStep((s) => s + 1);
      }, 200);
    }
  };

  const getRiskDetails = (score: number) => {
    if (score <= 10) {
      return {
        level: "low",
        title: b.levels.low.title,
        color: "text-emerald-700 dark:text-emerald-300",
        bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800",
        recommendation: b.levels.low.recommendation,
      };
    } else if (score <= 20) {
      return {
        level: "mild",
        title: b.levels.mild.title,
        color: "text-amber-700 dark:text-amber-300",
        bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800",
        recommendation: b.levels.mild.recommendation,
      };
    } else if (score <= 30) {
      return {
        level: "moderate",
        title: b.levels.moderate.title,
        color: "text-orange-700 dark:text-orange-300",
        bg: "bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800",
        recommendation: b.levels.moderate.recommendation,
      };
    } else {
      return {
        level: "severe",
        title: b.levels.severe.title,
        color: "text-rose-700 dark:text-rose-300",
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800",
        recommendation: b.levels.severe.recommendation,
      };
    }
  };

  const handleSubmit = async () => {
    const total = answers.reduce((a, c) => a + (c >= 0 ? c : 0), 0);
    const details = getRiskDetails(total);
    setSaving(true);
    try {
      if (onSave) {
        await onSave(total, details.level, answers);
      }
      setCompletedResult({ score: total, level: details.level });
      setIsTakingTest(false);
    } finally {
      setSaving(false);
    }
  };

  const canSubmit = answers.every((a) => a >= 0);

  // Chart data from history
  const chartData = assessments.slice(0, 6).reverse().map((a) => ({
    date: formatDate(a.created_at, { month: "short", day: "numeric" }),
    score: a.total_score,
  }));

  return (
    <section className="bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold tracking-wider uppercase">
            <Heart className="w-4 h-4 fill-rose-500" />
            <span>{b.eyebrow}</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {b.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {interpolate(b.subtitle, { name: patientName })}
          </p>
        </div>

        {!isTakingTest && (
          <button
            type="button"
            onClick={() => {
              setAnswers(new Array(12).fill(-1));
              setCurrentStep(0);
              setCompletedResult(null);
              setIsTakingTest(true);
            }}
            className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition self-start sm:self-auto flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{b.takeCheckIn}</span>
          </button>
        )}
      </div>

      {/* Mode 1: Taking the Assessment */}
      {isTakingTest ? (
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-[var(--card-border)] dark:border-slate-700 space-y-6">
          {/* Question progress */}
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>
              {interpolate(b.questionOf, { current: currentStep + 1, total: ZBI_QUESTIONS.length })}
            </span>
            <span>
              {interpolate(b.answered, { count: answers.filter((a) => a >= 0).length, total: ZBI_QUESTIONS.length })}
            </span>
          </div>

          <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
            <div
              className="bg-rose-500 h-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / ZBI_QUESTIONS.length) * 100}%` }}
            />
          </div>

          {/* Question text */}
          <div className="py-2">
            <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              &ldquo;{ZBI_QUESTIONS[currentStep]}&rdquo;
            </h4>
          </div>

          {/* Likert 5 Choices */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {LIKERT_OPTIONS.map((opt) => {
              const isSelected = answers[currentStep] === opt.score;
              return (
                <button
                  key={opt.score}
                  type="button"
                  onClick={() => handleSelectOption(opt.score)}
                  className={`py-3 px-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-all text-center ${
                    isSelected
                      ? "bg-rose-600 border-rose-600 text-white shadow-md ring-2 ring-rose-400"
                      : "bg-white dark:bg-slate-800 border-[var(--card-border)] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-300"
                  }`}
                >
                  <div className="font-bold text-sm">{opt.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">({opt.score} {dict.common.pts})</div>
                </button>
              );
            })}
          </div>

          {/* Step navigation */}
          <div className="flex justify-between items-center pt-4 border-t border-[var(--card-border)] dark:border-slate-700">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => s - 1)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold disabled:opacity-30 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> {dict.common.previous}
            </button>

            {currentStep < ZBI_QUESTIONS.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => s + 1)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
              >
                {dict.common.next} <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSubmit || saving}
                onClick={handleSubmit}
                className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {saving ? b.submitting : b.submitAssessment}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Mode 2: Summary Dashboard & Trend */
        <div className="space-y-6">
          {completedResult || latestAssessment ? (
            (() => {
              const activeScore = completedResult ? completedResult.score : latestAssessment.total_score;
              const details = getRiskDetails(activeScore);
              return (
                <div className={`p-5 rounded-3xl border ${details.bg} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className={`w-5 h-5 ${details.color}`} />
                      <span className={`text-xs font-black uppercase tracking-wider ${details.color}`}>
                        {details.title}
                      </span>
                    </div>
                    <span className="text-xl font-black text-slate-900 dark:text-white">
                      {activeScore} {b.outOf48}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {details.recommendation}
                  </p>
                </div>
              );
            })()
          ) : (
            <div className="p-6 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-[var(--card-border)] dark:border-slate-700 space-y-2">
              <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {b.noRecordTitle}
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {b.noRecordDesc}
              </p>
            </div>
          )}

          {/* Historical Trend */}
          {chartData.length > 1 && (
            <div className="pt-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-2">
                <BarChart2 className="w-4 h-4" />
                <span>{b.historyTitle}</span>
              </div>
              <div className="w-full h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} />
                    <YAxis domain={[0, 48]} tick={{ fontSize: 10, fill: "#64748b" }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-2 rounded-xl text-xs shadow-lg">
                              <div>{d.date}</div>
                              <div className="font-bold text-rose-400">{b.scorePrefix}: {d.score} / 48</div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="score" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
