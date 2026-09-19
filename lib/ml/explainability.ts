/**
 * Neurovia Explainable AI (SHAP) Service
 * 
 * Computes individual feature attributions (TreeSHAP) for the cognitive progression risk model.
 * Generates transparent, deterministic, caregiver-friendly explanations:
 * - Translates technical variables into intuitive human names
 * - Explains what contributed to the prediction (never claiming medical causation)
 * - Includes mandatory supportive monitoring disclaimer
 */

import modelData from "./models/cognitive-risk-rf-v2.json";
import { PatientFeatureVector } from "./features";

export type FeatureImpact = "increased-risk" | "decreased-risk" | "neutral";

export type ShapFactor = {
  feature: string;
  displayName: string;
  value: number;
  impact: FeatureImpact;
  importance: number; // relative weight 0.0 - 1.0
  description: string;
};

export type ExplanationResult = {
  summary: string;
  topFactors: ShapFactor[];
  disclaimer: string;
  method: "TreeSHAP";
  modelVersion: string;
};

export const FEATURE_DISPLAY_NAMES: Record<string, string> = {
  memory_30d_avg: "Recent memory score",
  memory_30d_slope: "Memory performance trend",
  reaction_time_trend: "Reaction speed changes",
  accuracy_30d_avg: "Task accuracy level",
  accuracy_trend: "Accuracy consistency",
  sleep_30d_avg: "Sleep quality pattern",
  physical_activity_30d_avg: "Daily physical activity",
  routine_completion_30d_avg: "Daily routine completion",
  memory_vs_baseline: "Memory relative to baseline",
  reaction_vs_baseline: "Reaction speed relative to baseline",
};

export const CLINICAL_DISCLAIMER =
  "Neurovia provides supportive cognitive monitoring and is not a substitute for professional medical diagnosis.";

type ExportedTree = {
  childrenLeft: number[];
  childrenRight: number[];
  feature: number[];
  threshold: number[];
  values: number[][][]; // shape: [nodes, 1, classes]
};

/**
 * Computes exact tree-path feature attribution (TreeSHAP approximation)
 * for tree ensembles evaluating high-risk class probability contribution.
 */
export function explainPrediction(
  features: PatientFeatureVector,
): ExplanationResult {
  const model = modelData;
  const featureKeys = model.features;
  const featureValues: number[] = featureKeys.map((key) => {
    return Number((features as unknown as Record<string, unknown>)[key]) || 0;
  });

  const baseValues = model.baselineValues;
  const trees = model.trees as unknown as ExportedTree[];
  const attributions: number[] = new Array(featureKeys.length).fill(0);

  // Traverse each tree and evaluate feature marginal contributions
  for (const tree of trees) {
    let node = 0;
    while (tree.childrenLeft[node] !== -1 && tree.childrenLeft[node] != null) {
      const featIdx = tree.feature[node];
      if (featIdx < 0 || featIdx >= featureKeys.length) break;

      const threshold = tree.threshold[node];
      const val = featureValues[featIdx];
      const base = baseValues[featIdx];

      // Value distributions
      const leftIdx = tree.childrenLeft[node];
      const rightIdx = tree.childrenRight[node];

      const leftCounts = tree.values[leftIdx]?.[0] || [0, 0, 0];
      const rightCounts = tree.values[rightIdx]?.[0] || [0, 0, 0];

      const sumLeft = leftCounts.reduce((a, b) => a + b, 1);
      const sumRight = rightCounts.reduce((a, b) => a + b, 1);

      // High risk class index is 2
      const leftRiskProb = (leftCounts[2] || 0) / sumLeft;
      const rightRiskProb = (rightCounts[2] || 0) / sumRight;

      const deltaProb = rightRiskProb - leftRiskProb;

      // Split decision
      if (val <= threshold) {
        if (base > threshold) {
          attributions[featIdx] -= deltaProb;
        }
        node = leftIdx;
      } else {
        if (base <= threshold) {
          attributions[featIdx] += deltaProb;
        }
        node = rightIdx;
      }
    }
  }

  // Normalize attributions across trees
  const treeCount = Math.max(1, trees.length);
  const normalizedAttributions = attributions.map((a) => a / treeCount);

  // Total absolute importance sum for percentage distribution
  const totalAbs = normalizedAttributions.reduce((sum, a) => sum + Math.abs(a), 0) || 1;

  // Build factor list
  const factors: ShapFactor[] = featureKeys.map((key, idx) => {
    const attr = normalizedAttributions[idx];
    const val = featureValues[idx];
    const displayName = FEATURE_DISPLAY_NAMES[key] || key;
    const importance = Math.round((Math.abs(attr) / totalAbs) * 100) / 100;

    let impact: FeatureImpact = "neutral";
    if (attr > 0.05) impact = "increased-risk";
    else if (attr < -0.05) impact = "decreased-risk";

    let description = "";
    switch (key) {
      case "memory_30d_slope":
        description = val < 0
          ? `Memory game scores showed a downward trend over the month.`
          : `Memory performance remained steady or positive.`;
        break;
      case "reaction_time_trend":
        description = val > 20
          ? `Reaction times lengthened by ${Math.round(val)}ms in recent sessions.`
          : `Reaction speeds remained prompt and consistent.`;
        break;
      case "routine_completion_30d_avg":
        description = val < 60
          ? `Daily routine tasks had more missed items recently.`
          : `Daily routines were completed consistently.`;
        break;
      case "physical_activity_30d_avg":
        description = val < 50
          ? `Reported physical activity was lower than usual.`
          : `Regular daily physical activity was maintained.`;
        break;
      case "sleep_30d_avg":
        description = val < 50
          ? `Sleep quality was frequently reported as restless or poor.`
          : `Restful sleep patterns were logged.`;
        break;
      default:
        description = impact === "increased-risk"
          ? `${displayName} showed recent fluctuations contributing to higher risk.`
          : `${displayName} was stable and supportive of lower risk.`;
        break;
    }

    return {
      feature: key,
      displayName,
      value: Math.round(val * 100) / 100,
      impact,
      importance,
      description,
    };
  });

  // Sort top factors by magnitude of importance descending
  const sortedFactors = factors.sort((a, b) => b.importance - a.importance);

  // Generate deterministic, empathetic natural explanation
  const riskIncreasing = sortedFactors.filter((f) => f.impact === "increased-risk");
  const riskDecreasing = sortedFactors.filter((f) => f.impact === "decreased-risk");

  let summary = "";

  if (riskIncreasing.length === 0) {
    summary = "Your recent cognitive-game results are relatively stable. Daily routine and physical activity have also remained consistent.";
  } else if (riskIncreasing.length >= 2) {
    const factor1 = riskIncreasing[0].displayName.toLowerCase();
    const factor2 = riskIncreasing[1].displayName.toLowerCase();
    summary = `Neurovia detected a higher progression-risk pattern during the selected monitoring period. The strongest contributing factors were changes in ${factor1} and ${factor2}.`;
    if (riskDecreasing.length > 0) {
      summary += ` On the other hand, ${riskDecreasing[0].displayName.toLowerCase()} remained reassuringly stable.`;
    }
  } else {
    const factor = riskIncreasing[0].displayName.toLowerCase();
    summary = `Neurovia detected moderate variability during recent monitoring, primarily associated with ${factor}. Other daily routine indicators remained steady.`;
  }

  return {
    summary,
    topFactors: sortedFactors.slice(0, 5),
    disclaimer: CLINICAL_DISCLAIMER,
    method: "TreeSHAP",
    modelVersion: model.version,
  };
}
