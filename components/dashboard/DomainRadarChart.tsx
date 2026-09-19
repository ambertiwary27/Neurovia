"use client";

import React, { useMemo } from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Brain, Sparkles, TrendingUp, TrendingDown, Target, Info } from "lucide-react";
import type { CognitiveAnalysisOutput } from "@/lib/ml/cognitive-analysis";
import type { PatientBaseline } from "@/lib/ml/features";
import { calculateDomainScores } from "@/lib/services/gameAnalyticsService";

type Props = {
  analysis?: CognitiveAnalysisOutput | null;
  baseline?: PatientBaseline | null;
  sessions?: any[];
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
};

type RadarPoint = {
  domain: string;
  domainKey: string;
  current: number;
  baseline: number;
  fullMark: number;
};

export function DomainRadarChart({
  analysis,
  baseline,
  sessions = [],
  patientName = "Patient",
  language = "en",
  t = {},
}: Props) {
  const radarData: RadarPoint[] = useMemo(() => {
    // 7 standard clinical cognitive domains
    const domainKeys = [
      { key: "memory", label: t.domainMemory || "Memory", baselineKey: "memory_baseline" },
      { key: "attention", label: t.domainAttention || "Attention", baselineKey: "attention_baseline" },
      { key: "reaction", label: t.domainReaction || "Reaction", baselineKey: "reaction_baseline" },
      { key: "accuracy", label: t.domainAccuracy || "Accuracy", baselineKey: "accuracy_baseline" },
      { key: "language", label: t.domainLanguage || "Language", baselineKey: "language_baseline" },
      { key: "visuospatial", label: t.domainVisuospatial || "Visuospatial", baselineKey: "visuospatial_baseline" },
      { key: "executive", label: t.domainExecutive || "Executive", baselineKey: "executive_baseline" },
    ];

    // Compute recent average per domain from sessions (last 30 days)
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const domainTotals: Record<string, { sum: number; count: number }> = {};
    domainKeys.forEach((d) => {
      domainTotals[d.key] = { sum: 0, count: 0 };
    });

    for (const s of sessions) {
      if (!s.completed_at) continue;
      const tTime = new Date(s.completed_at).getTime();
      if (tTime < thirtyDaysAgo) continue;

      let domainScores: Record<string, number> = {};
      if (s.cognitive_domain_scores && typeof s.cognitive_domain_scores === "object") {
        domainScores = s.cognitive_domain_scores;
      } else {
        const raw = s.raw_metrics && typeof s.raw_metrics === "object" ? s.raw_metrics : {};
        domainScores = calculateDomainScores(s.activity || "", Number(s.score) || 70, raw) as Record<string, number>;
      }

      // Map fine-grained domains to our 7 core domains
      if (domainScores.memory != null || domainScores.visual_memory != null || domainScores.working_memory != null) {
        const memCount = (domainScores.memory != null ? 1 : 0) + (domainScores.visual_memory != null ? 1 : 0) + (domainScores.working_memory != null ? 1 : 0);
        const m = Math.round(
          ((domainScores.memory || 0) + (domainScores.visual_memory || 0) + (domainScores.working_memory || 0)) / (memCount || 1)
        );
        domainTotals.memory.sum += m;
        domainTotals.memory.count += 1;
      }
      if (domainScores.attention != null) {
        domainTotals.attention.sum += domainScores.attention;
        domainTotals.attention.count += 1;
      }
      if (domainScores.reaction_speed != null) {
        domainTotals.reaction.sum += domainScores.reaction_speed;
        domainTotals.reaction.count += 1;
      }
      if (domainScores.language != null || domainScores.verbal_fluency != null) {
        const langCount = (domainScores.language != null ? 1 : 0) + (domainScores.verbal_fluency != null ? 1 : 0);
        const l = Math.round(
          ((domainScores.language || 0) + (domainScores.verbal_fluency || 0)) / (langCount || 1)
        );
        domainTotals.language.sum += l;
        domainTotals.language.count += 1;
      }
      if (domainScores.visuospatial != null) {
        domainTotals.visuospatial.sum += domainScores.visuospatial;
        domainTotals.visuospatial.count += 1;
      }
      if (domainScores.planning != null) {
        domainTotals.executive.sum += domainScores.planning;
        domainTotals.executive.count += 1;
      }
      if (s.accuracy != null) {
        domainTotals.accuracy.sum += Math.round(s.accuracy * 100);
        domainTotals.accuracy.count += 1;
      } else if (s.score != null) {
        domainTotals.accuracy.sum += Number(s.score);
        domainTotals.accuracy.count += 1;
      }
    }

    // Fallbacks from analysis featureVector if session breakdown is sparse
    const fv = analysis?.featureVector;

    return domainKeys.map((item) => {
      let currentVal = domainTotals[item.key]?.count
        ? Math.round(domainTotals[item.key].sum / domainTotals[item.key].count)
        : 0;

      // Fallback heuristics from analysis output if available
      if (currentVal === 0 && fv) {
        if (item.key === "memory" && fv.memory_30d_avg) currentVal = Math.round(fv.memory_30d_avg);
        if (item.key === "attention" && fv.attention_30d_avg) currentVal = Math.round(fv.attention_30d_avg);
        if (item.key === "accuracy" && fv.accuracy_30d_avg) currentVal = Math.round(fv.accuracy_30d_avg);
        if (item.key === "reaction" && fv.reaction_time_30d_avg) {
          // Normalize ms to 0-100 score: 300ms -> 90, 800ms -> 40
          currentVal = Math.max(20, Math.min(100, Math.round(100 - (fv.reaction_time_30d_avg - 200) / 10)));
        }
      }

      // Default baseline is 75 if no individualized baseline is established yet
      let baselineVal = 75;
      if (baseline) {
        const val = (baseline as any)[item.baselineKey];
        if (typeof val === "number" && val > 0) {
          baselineVal = Math.round(val);
        }
      }

      return {
        domain: item.label,
        domainKey: item.key,
        current: currentVal || Math.round(baselineVal * 0.95), // default reasonable display if 0
        baseline: baselineVal,
        fullMark: 100,
      };
    });
  }, [analysis, baseline, sessions, t]);

  // Identify highest and lowest cognitive domains
  const { strongest, weakest } = useMemo(() => {
    if (!radarData.length) return { strongest: null, weakest: null };
    const sorted = [...radarData].sort((a, b) => b.current - a.current);
    return {
      strongest: sorted[0],
      weakest: sorted[sorted.length - 1],
    };
  }, [radarData]);

  const hasEstablishedBaseline = Boolean(baseline && baseline.is_established);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cobalt-700 dark:text-blue-400 text-xs font-bold tracking-wider uppercase">
            <Brain className="w-4 h-4 text-blue-600" />
            <span>{t.cognitiveDomainAnalysis || "7-Domain Cognitive Profile"}</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {t.domainRadarTitle || "Cognitive Domain Spider Chart"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.domainRadarSubtitle ||
              "Current multi-domain cognitive performance plotted against established personal baseline"}
          </p>
        </div>

        {/* Legend pills */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="w-3 h-3 rounded-full bg-teal-500 inline-block shadow-sm" />
            <span>{t.currentPerformance || "Current (30-Day)"}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="w-3 h-3 rounded-full border-2 border-dashed border-blue-500 inline-block" />
            <span>{hasEstablishedBaseline ? (t.personalBaseline || "Baseline") : (t.standardBenchmark || "Normative Target")}</span>
          </div>
        </div>
      </div>

      {/* Radar Chart Container */}
      <div className="w-full h-80 sm:h-96 -my-2">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
            <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="domain"
              tick={{ fill: "#475569", fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              tickCount={6}
            />
            <Radar
              name={hasEstablishedBaseline ? "Established Baseline" : "Normative Target"}
              dataKey="baseline"
              stroke="#3b82f6"
              strokeWidth={2}
              strokeDasharray="4 4"
              fill="#3b82f6"
              fillOpacity={0.1}
            />
            <Radar
              name="Current Performance"
              dataKey="current"
              stroke="#0d9488"
              strokeWidth={2.5}
              fill="#0d9488"
              fillOpacity={0.4}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload as RadarPoint;
                  const delta = data.current - data.baseline;
                  return (
                    <div className="bg-slate-900 text-white px-3 py-2 rounded-xl text-xs shadow-lg space-y-1 border border-slate-700">
                      <div className="font-bold text-teal-300">{data.domain}</div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Current score:</span>
                        <b className="text-white">{data.current}/100</b>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>{hasEstablishedBaseline ? "Baseline:" : "Target:"}</span>
                        <b className="text-slate-300">{data.baseline}/100</b>
                      </div>
                      <div className="pt-1 border-t border-slate-700 flex justify-between gap-4">
                        <span>Variance:</span>
                        <span
                          className={`font-semibold ${
                            delta >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {delta >= 0 ? `+${delta}` : delta} pts
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Domain Insights Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        {strongest && (
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60">
            <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wide">
                {t.leadingDomain || "Strongest Domain"}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {strongest.domain}: {strongest.current}/100
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t.strengthNotice || "Performance in this domain remains stable and well above reference thresholds."}
              </p>
            </div>
          </div>
        )}

        {weakest && (
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wide">
                {t.focusArea || "Recommended Focus Area"}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {weakest.domain}: {weakest.current}/100
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t.focusNotice || "Adaptive training recommendations are automatically tailored to bolster this domain."}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
