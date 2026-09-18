/**
 * Neurovia Integrated Cognitive Analysis Service
 * 
 * Combines:
 * - Cognitive game longitudinal trends
 * - Caregiver daily activity tracking
 * - Individual baseline comparison
 * - Calibrated Random Forest progression risk estimation
 * - Explainable AI (SHAP) feature attributions
 * - Data sufficiency gating
 */

import { buildPatientFeatures, GameSessionRecord, PatientBaseline, PatientFeatureVector } from "./features";
import { explainPrediction, ExplanationResult, CLINICAL_DISCLAIMER } from "./explainability";
import { DailyActivityLog } from "../services/activityService";
import modelData from "./models/cognitive-risk-rf-v1.json";

export type RiskLevel = "Low" | "Moderate" | "High";

export type CognitiveAnalysisOutput = {
  patientId: string;
  riskScore: number; // 0.00 - 1.00
  riskLevel: RiskLevel;
  confidence: number; // 0.00 - 1.00
  dataWindow: string; // e.g. "30 days"
  isSufficient: boolean;
  insufficiencyMessage?: string;
  featureVector: PatientFeatureVector;
  gameTrend: {
    memoryAvg: number;
    accuracyAvg: number;
    reactionTimeAvg: number;
    memorySlope: number;
    recentSessionsCount: number;
  };
  activityTrend: {
    sleepAvg: number;
    physicalActivityAvg: number;
    routineCompletionAvg: number;
    medicationAdherenceRate: number;
    recentLogsCount: number;
  };
  explanation: ExplanationResult;
  baseline: {
    isEstablished: boolean;
    memoryBaseline: number;
    reactionBaseline: number;
    accuracyBaseline: number;
  };
  generatedAt: string;
};

// Thresholds living in configuration as required by PART 7
export const RISK_THRESHOLDS = {
  LOW_MAX: 0.33,
  MODERATE_MAX: 0.66,
} as const;

export const MINIMUM_REQUIREMENTS = {
  MIN_GAME_SESSIONS: 3,
  MIN_ACTIVITY_LOGS: 2,
};

type ExportedTree = {
  childrenLeft: number[];
  childrenRight: number[];
  feature: number[];
  threshold: number[];
  values: number[][][];
};

function evaluateRiskScore(features: PatientFeatureVector): { riskScore: number; confidence: number } {
  const model = modelData;
  const featureKeys = model.features;
  const featureValues: number[] = featureKeys.map((key) => {
    return Number((features as unknown as Record<string, unknown>)[key]) || 0;
  });

  const trees = model.trees as unknown as ExportedTree[];
  let totalRiskProbability = 0;

  for (const tree of trees) {
    let node = 0;
    while (tree.childrenLeft[node] !== -1 && tree.childrenLeft[node] != null) {
      const featIdx = tree.feature[node];
      if (featIdx < 0 || featIdx >= featureKeys.length) break;
      const threshold = tree.threshold[node];
      const val = featureValues[featIdx];

      node = val <= threshold ? tree.childrenLeft[node] : tree.childrenRight[node];
    }
    const leafCounts = tree.values[node]?.[0] || [1, 1, 1];
    const sum = leafCounts.reduce((a, b) => a + b, 1);
    // Weighted risk: class 0 = 0.15, class 1 = 0.50, class 2 = 0.85
    const prob0 = (leafCounts[0] || 0) / sum;
    const prob1 = (leafCounts[1] || 0) / sum;
    const prob2 = (leafCounts[2] || 0) / sum;

    const treeScore = prob0 * 0.15 + prob1 * 0.50 + prob2 * 0.85;
    totalRiskProbability += treeScore;
  }

  const rawScore = totalRiskProbability / Math.max(1, trees.length);
  const riskScore = Math.max(0.05, Math.min(0.95, Math.round(rawScore * 100) / 100));

  // Higher confidence with more completed sessions
  const sessionFactor = Math.min(1.0, (features.total_game_sessions + features.total_activity_logs) / 15);
  const confidence = Math.round((0.65 + 0.30 * sessionFactor) * 100) / 100;

  return { riskScore, confidence };
}

export function determineRiskLevel(score: number): RiskLevel {
  if (score <= RISK_THRESHOLDS.LOW_MAX) return "Low";
  if (score <= RISK_THRESHOLDS.MODERATE_MAX) return "Moderate";
  return "High";
}

/**
 * Generates the complete cognitive progression analysis report
 */
export function generateCognitiveAnalysis(input: {
  patientId: string;
  gameSessions: GameSessionRecord[];
  activityLogs: DailyActivityLog[];
  baseline?: PatientBaseline | null;
  referenceDate?: Date;
}): CognitiveAnalysisOutput {
  const referenceDate = input.referenceDate || new Date();
  const featureVector = buildPatientFeatures(
    input.gameSessions,
    input.activityLogs,
    input.baseline,
    referenceDate,
  );

  const isSufficient = featureVector.has_sufficient_data;

  const { riskScore, confidence } = evaluateRiskScore(featureVector);
  const riskLevel = determineRiskLevel(riskScore);
  const explanation = explainPrediction(featureVector);

  let insufficiencyMessage: string | undefined;
  if (!isSufficient) {
    insufficiencyMessage =
      "Not enough information yet. Continue playing cognitive games and recording daily activities to build a meaningful trend.";
  }

  return {
    patientId: input.patientId,
    riskScore: isSufficient ? riskScore : 0.2,
    riskLevel: isSufficient ? riskLevel : "Low",
    confidence: isSufficient ? confidence : 0.35,
    dataWindow: "30 days",
    isSufficient,
    insufficiencyMessage,
    featureVector,
    gameTrend: {
      memoryAvg: featureVector.memory_30d_avg,
      accuracyAvg: featureVector.accuracy_30d_avg,
      reactionTimeAvg: featureVector.reaction_time_30d_avg,
      memorySlope: featureVector.memory_30d_slope,
      recentSessionsCount: featureVector.total_game_sessions,
    },
    activityTrend: {
      sleepAvg: featureVector.sleep_30d_avg,
      physicalActivityAvg: featureVector.physical_activity_30d_avg,
      routineCompletionAvg: featureVector.routine_completion_30d_avg,
      medicationAdherenceRate: featureVector.medication_adherence_30d,
      recentLogsCount: featureVector.total_activity_logs,
    },
    explanation,
    baseline: {
      isEstablished: Boolean(input.baseline?.is_established),
      memoryBaseline: input.baseline?.memory_baseline ?? 75,
      reactionBaseline: input.baseline?.reaction_baseline ?? 450,
      accuracyBaseline: input.baseline?.accuracy_baseline ?? 80,
    },
    generatedAt: referenceDate.toISOString(),
  };
}
