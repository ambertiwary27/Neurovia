"use client";

import React, { useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Sparkles,
  Info,
  Activity,
  Brain,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { CognitiveAnalysisOutput } from "../../lib/ml/cognitive-analysis";
import { useTranslation } from "@/lib/i18n";

type Props = {
  analysis?: CognitiveAnalysisOutput | null;
  patientName?: string;
  gameSessions?: any[];
  activityLogs?: any[];
  analysisHistory?: any[];
  language?: string;
  t?: Record<string, string>;
};

export function CognitiveAnalysisDashboard({
  analysis,
  gameSessions = [],
  activityLogs = [],
  analysisHistory = [],
}: Props) {
  const { dict, formatDate, formatDateTime, translateError } = useTranslation();
  const ca = dict.dashboard.cogAnalysis;
  const dm = dict.dashboard.radar.domains;
  const [timeWindow, setTimeWindow] = useState<"7d" | "30d" | "90d">("30d");
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<any | null>(null);
  const [showObservability, setShowObservability] = useState(false);

  if (!analysis || !analysis.isSufficient) {
    return (
      <section className="space-y-6 my-4" aria-labelledby="cog-analysis-title">
        <div className="p-6 bg-slate-50 border border-[var(--card-border)] rounded-3xl text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
            <Info className="w-6 h-6" />
          </div>
          <h2 id="cog-analysis-title" className="text-lg font-bold text-slate-800">
            {ca.title}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {analysis?.insufficiencyMessage
              ? translateError(analysis.insufficiencyMessage)
              : ca.insufficientFallback}
          </p>
          <div className="inline-flex items-center gap-4 text-xs font-semibold text-slate-500 pt-1">
            <span>{ca.gamesPlayed}: {analysis?.featureVector?.total_game_sessions || gameSessions.length} / 3</span>
            <span>{ca.dailyLogs}: {analysis?.featureVector?.total_activity_logs || activityLogs.length} / 2</span>
          </div>
        </div>
      </section>
    );
  }

  const riskLevel = analysis.riskLevel;
  const isHigh = riskLevel === "High";
  const isModerate = riskLevel === "Moderate";
  const localizedRiskLevel = isHigh ? ca.riskHigh : isModerate ? ca.riskModerate : ca.riskLow;

  const riskColor = isHigh
    ? "text-rose-600 bg-rose-50 border-rose-200"
    : isModerate
    ? "text-amber-600 bg-amber-50 border-amber-200"
    : "text-emerald-600 bg-emerald-50 border-emerald-200";

  const riskBadge = isHigh
    ? "bg-rose-100 text-rose-800 border-rose-300"
    : isModerate
    ? "bg-amber-100 text-amber-800 border-amber-300"
    : "bg-emerald-100 text-emerald-800 border-emerald-300";

  // Filter game chart points based on time window
  const daysLimit = timeWindow === "7d" ? 7 : timeWindow === "30d" ? 30 : 90;
  const cutoff = Date.now() - daysLimit * 86400000;

  const chartData = [...gameSessions]
    .filter((s) => new Date(s.completed_at).getTime() >= cutoff)
    .sort((a, b) => new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime())
    .map((s) => {
      const dScores = typeof s.cognitive_domain_scores === "object" ? s.cognitive_domain_scores || {} : {};
      return {
        date: s.completed_at.slice(5, 10),
        score: Number(s.score) || 0,
        memory: Number(dScores.memory ?? s.score) || 0,
        attention: Number(dScores.attention ?? s.score) || 0,
        reactionSpeed: Number(dScores.reaction_speed ?? (s.reaction_time_ms ? Math.max(0, 100 - s.reaction_time_ms / 10) : s.score)) || 0,
      };
    });

  return (
    <section className="space-y-6 my-4" aria-labelledby="cog-analysis-title">
      {/* 1. CURRENT RISK CARD */}
      <div className={`p-6 border rounded-3xl shadow-xs transition-all ${riskColor}`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 opacity-90">
              <Sparkles className="w-4 h-4" /> {ca.eyebrow}
            </span>
            <h2 id="cog-analysis-title" className="text-2xl font-black tracking-tight text-slate-900">
              {ca.riskHeading}: {localizedRiskLevel}
            </h2>
            <p className="text-xs text-slate-600">
              {ca.assessedOver} {analysis.dataWindow} · {analysis.featureVector.total_game_sessions} {ca.gameSessionsUnit} · {analysis.featureVector.total_activity_logs} {ca.dailyRecordsUnit}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-2xl font-black text-slate-900">
                {Math.round(analysis.riskScore * 100)}%
              </div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                {ca.riskScoreLabel}
              </span>
            </div>
            <div className={`px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-wider ${riskBadge}`}>
              {localizedRiskLevel} {ca.riskSuffix}
            </div>
          </div>
        </div>

        {/* Supportive Medical Disclaimer */}
        <div className="mt-4 pt-3 border-t border-[var(--card-border)] flex items-start gap-2 text-xs text-slate-600">
          <Info className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
          <span>{dict.common.supportiveDisclaimer}</span>
        </div>
      </div>

      {/* 2. WHY THIS RESULT? (Explainable AI / SHAP section) */}
      <div className="p-6 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs space-y-4">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
            <Brain className="w-4 h-4" /> {ca.shapHeading}
          </span>
          <h3 className="text-lg font-bold text-slate-800 mt-1">
            {ca.shapQuestion}
          </h3>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            {analysis.explanation.summary}
          </p>
        </div>

        {/* Top Factors breakdown */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {ca.shapContributors}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.explanation.topFactors.map((factor, idx) => {
              const isRiskIncrease = factor.impact === "increased-risk";
              const isRiskDecrease = factor.impact === "decreased-risk";

              const factorBadge = isRiskIncrease
                ? "text-rose-700 bg-rose-50 border-rose-200"
                : isRiskDecrease
                ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                : "text-slate-700 bg-slate-50 border-[var(--card-border)]";

              return (
                <div
                  key={idx}
                  className="p-3.5 border border-[var(--card-border)] rounded-2xl bg-slate-50/50 space-y-2 hover:border-slate-300 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-sm">
                      {factor.displayName}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold flex items-center gap-1 ${factorBadge}`}>
                      {isRiskIncrease ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : isRiskDecrease ? (
                        <TrendingDown className="w-3 h-3" />
                      ) : (
                        <Minus className="w-3 h-3" />
                      )}
                      {isRiskIncrease ? ca.shapHigherRisk : isRiskDecrease ? ca.shapSupportive : ca.shapNeutral}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-snug">
                    {factor.description}
                  </p>

                  {/* Relative importance bar */}
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isRiskIncrease ? "bg-rose-500" : isRiskDecrease ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                      style={{ width: `${Math.min(100, factor.importance * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Personal Baseline comparison card */}
        {analysis.baseline && (
          <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-indigo-900 block">{ca.baselineTitle}</span>
              <span className="text-indigo-700">
                {analysis.baseline.isEstablished
                  ? ca.baselineDesc
                  : ca.baselineEstablishing}
              </span>
            </div>
            <div className="flex gap-4 font-semibold text-indigo-900 shrink-0">
              <span>{ca.memoryBase}: {analysis.baseline.memoryBaseline}</span>
              <span>{ca.reactionBase}: {analysis.baseline.reactionBaseline}ms</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. GAME PERFORMANCE TREND CHARTS */}
      <div className="p-6 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4" /> {ca.chartTitle}
            </span>
            <h3 className="text-lg font-bold text-slate-800 mt-0.5">
              {ca.domainHistoryTab}
            </h3>
          </div>

          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
            {(["7d", "30d", "90d"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setTimeWindow(w)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  timeWindow === w ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {w === "7d" ? ca.window7d : w === "30d" ? ca.window30d : ca.window90d}
              </button>
            ))}
          </div>
        </div>

        {chartData.length > 0 ? (
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" name={dm.memory} dataKey="memory" stroke="#6366F1" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" name={dm.attention} dataKey="attention" stroke="#06B6D4" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" name={dm.reaction} dataKey="reactionSpeed" stroke="#10B981" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="p-8 text-center bg-slate-50 rounded-2xl text-xs text-slate-500">
            {ca.noSessionsInWindow} ({daysLimit})
          </div>
        )}
      </div>

      {/* 4. AI DECISION HISTORY (Part 10 requirement) */}
      {analysisHistory.length > 0 && (
        <div className="p-6 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> {ca.historyEyebrow}
              </span>
              <h3 className="text-lg font-bold text-slate-800 mt-0.5">
                {ca.historyTitle}
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              {analysisHistory.length} {ca.savedEvaluations}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {analysisHistory.slice(0, 5).map((item, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-slate-400 font-medium">
                    {formatDate(item.created_at)}
                  </span>
                  <p className="font-bold text-slate-800 text-sm">
                    {item.risk_level === "High" ? ca.riskHigh : item.risk_level === "Moderate" ? ca.riskModerate : ca.riskLow} {ca.riskSuffix} ({Math.round(item.risk_score * 100)}%)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedHistoryItem(item)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--card-border)] text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  {ca.viewExplanation}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MODEL OBSERVABILITY PANEL (Part 22) */}
      <div className="border border-[var(--card-border)] rounded-2xl p-4 bg-slate-50 space-y-2">
        <button
          type="button"
          onClick={() => setShowObservability(!showObservability)}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider"
        >
          <span>{ca.observabilityToggle}</span>
          {showObservability ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showObservability && (
          <div className="pt-3 border-t border-[var(--card-border)] text-xs text-slate-600 space-y-1.5 font-mono">
            <div><b>{ca.modelLabel}:</b> {ca.modelName}</div>
            <div><b>{ca.versionLabel}:</b> {ca.versionValue}</div>
            <div><b>{ca.featuresLabel}:</b> {ca.featuresValue}</div>
            <div><b>{ca.explainabilityLabel}:</b> {ca.explainabilityValue}</div>
            <div><b>{ca.trainingRefLabel}:</b> {ca.trainingRefValue}</div>
            <div><b>{ca.generatedLabel}:</b> {formatDateTime(analysis.generatedAt)}</div>
          </div>
        )}
      </div>

      {/* Modal for History Item Explanation */}
      {selectedHistoryItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {ca.evaluationFrom} {formatDate(selectedHistoryItem.created_at)}
            </h3>
            <div className="p-3 bg-slate-50 rounded-xl text-xs font-semibold text-slate-700">
              {ca.riskLevelLabel}: {selectedHistoryItem.risk_level === "High" ? ca.riskHigh : selectedHistoryItem.risk_level === "Moderate" ? ca.riskModerate : ca.riskLow} ({Math.round(selectedHistoryItem.risk_score * 100)}%)
            </div>
            <p className="text-sm text-slate-600">
              {typeof selectedHistoryItem.explanation === "object"
                ? selectedHistoryItem.explanation.summary
                : ca.savedPredictionNote}
            </p>
            <button
              type="button"
              onClick={() => setSelectedHistoryItem(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-sm"
            >
              {dict.common.close}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
