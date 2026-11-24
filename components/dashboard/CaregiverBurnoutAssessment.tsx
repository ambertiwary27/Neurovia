"use client";

import React, { useState } from "react";
import { Heart, ShieldAlert, Sparkles, CheckCircle2, ChevronRight, ChevronLeft, AlertTriangle, ArrowRight, UserCheck, BarChart2 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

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

const ZBI_QUESTIONS = [
  "Do you feel that because of the time you spend with your loved one, you don't have enough time for yourself?",
  "Do you feel stressed between caring for your loved one and trying to meet other responsibilities (work, family)?",
  "Do you feel emotionally drained or angry when you are caring for your loved one?",
  "Do you feel that caregiving currently affects your relationship with other family members or friends in a strained way?",
  "Do you feel physically exhausted or strained when caring for your loved one?",
  "Do you feel your own physical or mental health has suffered because of your caregiving involvement?",
  "Do you feel that you don't have as much personal privacy as you would like?",
  "Do you feel that your social life or hobbies have diminished because you are caring for your loved one?",
  "Do you feel that you have lost control of your personal routine since caregiving began?",
  "Do you feel uncertain or overwhelmed about what to do next regarding your loved one's care?",
  "Do you feel that you should be doing more for your loved one than you currently do?",
  "Overall, do you feel burdened in caring for your loved one?",
];

const LIKERT_OPTIONS = [
  { label: "Never", score: 0 },
  { label: "Rarely", score: 1 },
  { label: "Sometimes", score: 2 },
  { label: "Quite Frequently", score: 3 },
  { label: "Nearly Always", score: 4 },
];

export function CaregiverBurnoutAssessment({
  assessments = [],
  onSave,
  patientName = "Patient",
  language = "en",
  t = {},
}: Props) {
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
        title: "Little or No Burden",
        color: "text-emerald-700 dark:text-emerald-300",
        bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800",
        recommendation:
          "You are managing caregiver responsibilities well. Continue setting aside intentional restorative time for your own rest and personal passions.",
      };
    } else if (score <= 20) {
      return {
        level: "mild",
        title: "Mild to Moderate Strain",
        color: "text-amber-700 dark:text-amber-300",
        bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800",
        recommendation:
          "You may be experiencing mild caregiver strain. Consider delegating small daily chores to other family members and maintaining a regular sleep schedule.",
      };
    } else if (score <= 30) {
      return {
        level: "moderate",
        title: "Moderate to High Burnout",
        color: "text-orange-700 dark:text-orange-300",
        bg: "bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800",
        recommendation:
          "High caregiver stress detected. We strongly recommend scheduling respite care, joining a local caregiver support circle, and consulting with your doctor.",
      };
    } else {
      return {
        level: "severe",
        title: "Severe Burnout Risk",
        color: "text-rose-700 dark:text-rose-300",
        bg: "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800",
        recommendation:
          "Your wellbeing is at acute risk. Please prioritize your own health immediately: talk to a physician or professional counselor, and share caregiving duties without delay.",
      };
    }
  };

  const handleSubmit = async () => {
    const total = answers.reduce((a, b) => a + (b >= 0 ? b : 0), 0);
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
  const chartData = assessments.slice(0, 6).reverse().map((a, i) => ({
    date: new Date(a.created_at).toLocaleDateString(language || "en", { month: "short", day: "numeric" }),
    score: a.total_score,
  }));

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold tracking-wider uppercase">
            <Heart className="w-4 h-4 fill-rose-500" />
            <span>Caregiver Mental Health & Wellbeing</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            Zarit Burden Assessment (ZBI-12)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Caring for {patientName} requires caring for yourself. Measure and monitor caregiver fatigue over time.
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
            <span>Take Check-in (2 mins)</span>
          </button>
        )}
      </div>

      {/* Mode 1: Taking the Assessment */}
      {isTakingTest ? (
        <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-6">
          {/* Question progress */}
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>
              Question {currentStep + 1} of {ZBI_QUESTIONS.length}
            </span>
            <span>
              {answers.filter((a) => a >= 0).length} of {ZBI_QUESTIONS.length} answered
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
                      : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-300"
                  }`}
                >
                  <div className="font-bold text-sm">{opt.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">({opt.score} pts)</div>
                </button>
              );
            })}
          </div>

          {/* Step navigation */}
          <div className="flex justify-between items-center pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => s - 1)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold disabled:opacity-30 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {currentStep < ZBI_QUESTIONS.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => s + 1)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSubmit || saving}
                onClick={handleSubmit}
                className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {saving ? "Saving..." : "Submit Assessment"}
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
                      {activeScore} / 48 pts
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {details.recommendation}
                  </p>
                </div>
              );
            })()
          ) : (
            <div className="p-6 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
              <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No caregiver assessment recorded yet
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Take a confidential 2-minute Zarit Burden assessment to establish your personal caregiver wellbeing baseline.
              </p>
            </div>
          )}

          {/* Historical Trend */}
          {chartData.length > 1 && (
            <div className="pt-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-2">
                <BarChart2 className="w-4 h-4" />
                <span>Burnout History (ZBI-12 Score Trend)</span>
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
                              <div className="font-bold text-rose-400">Score: {d.score} / 48</div>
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
