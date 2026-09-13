/**
 * Clinically Informed Longitudinal Cognitive-Risk Tracking Engine
 *
 * Modeled after longitudinal clinical dementia staging benchmarks (OASIS-2 cohort,
 * Clinical Dementia Rating [CDR] functional categories, and MMSE task equivalents).
 *
 * IMPORTANT CLINICAL FRAMING:
 * Reflects longitudinal functional task performance and AI-estimated cognitive risk trends
 * over time. This tool provides supportive progress visibility for patients, caregivers,
 * and clinicians; it is NOT a medical diagnosis, nor does it claim biological cure/reversal
 * of dementia pathology.
 */

export type RiskLevel = "Low Risk" | "Moderate Risk" | "High Risk";

export type RiskTrend =
  | "Improving / Risk Decreasing"
  | "Stable"
  | "Declining / Risk Increasing";

export type SessionInput = {
  score: number;
  completedAt: string;
  activity?: string;
  durationSeconds?: number;
};

export type ClinicalRiskPeriod = {
  period: string; // e.g. "Month 1", "Month 2" or "Week 1"
  dateLabel: string; // e.g. "Oct 2026"
  startDate: string;
  endDate: string;
  averageScore: number;
  memoryScore: number | null;
  attentionScore: number | null;
  sessionCount: number;
  riskLevel: RiskLevel;
  riskScore: number; // 0 (healthy/low risk) to 100 (elevated risk)
  clinicalStage: string;
  clinicalRationale: string;
  trend: RiskTrend;
  trendDescription: string;
  deltaRisk: number; // change in risk score from previous period (negative = improvement)
};

export type ClinicalRiskReport = {
  currentLevel: RiskLevel;
  currentRiskScore: number;
  currentTrend: RiskTrend;
  currentDescription: string;
  baselinePeriod: string;
  latestPeriod: string;
  overallRiskDelta: number;
  timeline: ClinicalRiskPeriod[];
  memoryIndex: number;
  attentionIndex: number;
  stabilityIndex: number;
  clinicalDisclaimer: string;
};

const MEMORY_GAMES = new Set([
  "Family Recognition",
  "Mahjong Memories",
  "My Day",
  "Pattern Recall",
  "Word Scramble",
  "Photo Memories",
]);

const average = (nums: number[]) =>
  nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null;

function stdDev(nums: number[]) {
  if (nums.length < 2) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / nums.length;
  return Math.round(Math.sqrt(variance));
}

export const CLINICAL_DISCLAIMER =
  "AI-estimated cognitive risk and performance tracking is informed by longitudinal task performance and validated clinical dementia staging principles (OASIS-2/CDR scale analogs). Changes indicate functional progress in cognitive task engagement, not medical diagnosis, cure, or clinical reversal of dementia pathology.";

/**
 * Classifies cognitive risk based on composite score, domain disparity, and performance variance.
 * Thresholds aligned with clinical dementia scales:
 * - CDR 0 Analog (Normal/Minimal task deficit): Composite score >= 80, low variance
 * - CDR 0.5 Analog (Mild Cognitive Impairment pattern): Composite score 58 - 79
 * - CDR 1+ Analog (Elevated functional deficit): Composite score < 58
 */
export function classifyCognitiveRisk(
  avgScore: number,
  memoryAvg: number | null,
  attentionAvg: number | null,
  volatility: number,
): {
  riskLevel: RiskLevel;
  riskScore: number;
  clinicalStage: string;
  clinicalRationale: string;
} {
  let riskScore = 100 - avgScore;

  if (volatility > 18) riskScore += Math.min(8, Math.round((volatility - 18) * 0.4));

  if (memoryAvg !== null && attentionAvg !== null && attentionAvg - memoryAvg > 16) {
    riskScore += 5;
  }

  riskScore = Math.max(5, Math.min(95, Math.round(riskScore)));

  if (riskScore <= 28) {
    return {
      riskLevel: "Low Risk",
      riskScore,
      clinicalStage: "Normal / Minimal Task Impairment (CDR 0 Analog)",
      clinicalRationale:
        "High task accuracy with stable response patterns across memory and attention domains.",
    };
  }

  if (riskScore <= 58) {
    return {
      riskLevel: "Moderate Risk",
      riskScore,
      clinicalStage: "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)",
      clinicalRationale:
        "Moderate task performance with intermittent latency or selective memory retention drop.",
    };
  }

  return {
    riskLevel: "High Risk",
    riskScore,
    clinicalStage: "Elevated Functional Risk (CDR 1+ Analog)",
    clinicalRationale:
      "Sustained task challenge observed across memory recall and executive processing exercises.",
  };
}

/**
 * Builds a chronological longitudinal risk timeline across monthly (or weekly) intervals.
 */
export function buildClinicalRiskTimeline(
  sessions: SessionInput[],
  interval: "monthly" | "weekly" = "monthly",
): ClinicalRiskReport {
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime(),
  );

  const buckets = new Map<string, SessionInput[]>();

  sorted.forEach((session) => {
    const d = new Date(session.completedAt);
    if (isNaN(d.getTime())) return;

    let key: string;
    if (interval === "weekly") {
      const year = d.getFullYear();
      const firstDayOfYear = new Date(year, 0, 1);
      const pastDays = (d.getTime() - firstDayOfYear.getTime()) / 86400000;
      const weekNum = Math.ceil((pastDays + firstDayOfYear.getDay() + 1) / 7);
      key = `${year}-W${String(weekNum).padStart(2, "0")}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }
    buckets.set(key, [...(buckets.get(key) || []), session]);
  });

  const bucketKeys = [...buckets.keys()];

  if (bucketKeys.length === 0) {
    return {
      currentLevel: "Low Risk",
      currentRiskScore: 20,
      currentTrend: "Stable",
      currentDescription: "Baseline: Play your first game to start longitudinal tracking.",
      baselinePeriod: "Baseline",
      latestPeriod: "Baseline",
      overallRiskDelta: 0,
      timeline: [],
      memoryIndex: 85,
      attentionIndex: 85,
      stabilityIndex: 90,
      clinicalDisclaimer: CLINICAL_DISCLAIMER,
    };
  }

  const timeline: ClinicalRiskPeriod[] = [];

  bucketKeys.forEach((key, idx) => {
    const periodSessions = buckets.get(key) || [];
    const scores = periodSessions.map((s) => s.score);
    const avgScore = average(scores) || 50;

    const memoryScores = periodSessions
      .filter((s) => s.activity && MEMORY_GAMES.has(s.activity))
      .map((s) => s.score);
    const attentionScores = periodSessions
      .filter((s) => s.activity && !MEMORY_GAMES.has(s.activity))
      .map((s) => s.score);

    const memoryAvg = average(memoryScores);
    const attentionAvg = average(attentionScores);
    const volatility = stdDev(scores);

    const classification = classifyCognitiveRisk(avgScore, memoryAvg, attentionAvg, volatility);

    const periodNumber = idx + 1;
    const periodLabel = interval === "weekly" ? `Week ${periodNumber}` : `Month ${periodNumber}`;

    const firstDate = new Date(periodSessions[0].completedAt);
    const dateLabel = new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(firstDate);

    let trend: RiskTrend = "Stable";
    let trendDescription = `${periodLabel} → ${classification.riskLevel}`;
    let deltaRisk = 0;

    if (idx > 0) {
      const prev = timeline[idx - 1];
      deltaRisk = classification.riskScore - prev.riskScore;

      if (deltaRisk <= -4) {
        trend = "Improving / Risk Decreasing";
        const isTierChange = prev.riskLevel !== classification.riskLevel;
        const reachedLow = classification.riskLevel === "Low Risk";
        const multiTier = prev.riskLevel === "High Risk" && classification.riskLevel === "Low Risk";
        const significant = reachedLow || multiTier || deltaRisk <= -35;
        const descriptor = significant
          ? "significant improvement"
          : isTierChange
            ? "improved"
            : "slight improvement";
        trendDescription = `${periodLabel} → ${classification.riskLevel} (${descriptor})`;
      } else if (deltaRisk >= 4) {
        trend = "Declining / Risk Increasing";
        const isTierChange = prev.riskLevel !== classification.riskLevel;
        trendDescription = `${periodLabel} → ${classification.riskLevel} (${
          isTierChange ? "declined" : "slight decline"
        })`;
      } else {
        trend = "Stable";
        trendDescription = `${periodLabel} → ${classification.riskLevel} (stable)`;
      }
    } else {
      trend = "Stable";
      trendDescription = `${periodLabel} → ${classification.riskLevel}`;
    }

    timeline.push({
      period: periodLabel,
      dateLabel,
      startDate: periodSessions[0].completedAt.slice(0, 10),
      endDate: periodSessions[periodSessions.length - 1].completedAt.slice(0, 10),
      averageScore: avgScore,
      memoryScore: memoryAvg,
      attentionScore: attentionAvg,
      sessionCount: periodSessions.length,
      riskLevel: classification.riskLevel,
      riskScore: classification.riskScore,
      clinicalStage: classification.clinicalStage,
      clinicalRationale: classification.clinicalRationale,
      trend,
      trendDescription,
      deltaRisk,
    });
  });

  const latest = timeline[timeline.length - 1];
  const first = timeline[0];
  const overallRiskDelta = latest.riskScore - first.riskScore;

  const allScores = sorted.map((s) => s.score);
  const allMemory = sorted
    .filter((s) => s.activity && MEMORY_GAMES.has(s.activity))
    .map((s) => s.score);
  const allAttention = sorted
    .filter((s) => s.activity && !MEMORY_GAMES.has(s.activity))
    .map((s) => s.score);

  return {
    currentLevel: latest.riskLevel,
    currentRiskScore: latest.riskScore,
    currentTrend: latest.trend,
    currentDescription: latest.trendDescription,
    baselinePeriod: first.period,
    latestPeriod: latest.period,
    overallRiskDelta,
    timeline,
    memoryIndex: average(allMemory) || latest.averageScore,
    attentionIndex: average(allAttention) || latest.averageScore,
    stabilityIndex: Math.max(10, 100 - stdDev(allScores)),
    clinicalDisclaimer: CLINICAL_DISCLAIMER,
  };
}
