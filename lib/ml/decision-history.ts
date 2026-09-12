import {
  predictDifficulty,
  type PerformanceSample,
} from "./adaptive-difficulty";

export type DecisionSession = {
  id: number;
  activity: string;
  score: number;
  level: number;
  durationSeconds: number;
  completedAt: string;
};

export type ModelDecision = {
  id: number;
  activity: string;
  score: number;
  playedLevel: number;
  nextLevel: number;
  delta: -1 | 0 | 1 | 2;
  confidence: number;
  label: "lighter" | "steady" | "harder" | "challenge";
  title: string;
  reason: string;
  completedAt: string;
  model: string;
};

export function buildDecisionHistory(
  sessionsNewestFirst: DecisionSession[],
): ModelDecision[] {
  const histories = new Map<string, PerformanceSample[]>();
  const decisions: ModelDecision[] = [];
  [...sessionsNewestFirst].reverse().forEach((session) => {
    const history = histories.get(session.activity) || [];
    const prediction = predictDifficulty({
      currentScore: session.score,
      currentLevel: session.level,
      durationSeconds: session.durationSeconds,
      plays: history.length,
      history: [...history].reverse().slice(0, 10),
    });
    const title =
      prediction.delta < 0
        ? "Difficulty reduced"
        : prediction.delta === 0
          ? "Level kept steady"
          : prediction.delta === 1
            ? "Next level unlocked"
            : "Two-level challenge unlocked";
    decisions.push({
      id: session.id,
      activity: session.activity,
      score: session.score,
      playedLevel: session.level,
      nextLevel: prediction.nextLevel,
      delta: prediction.delta,
      confidence: prediction.confidence,
      label: prediction.label,
      title,
      reason: prediction.reason,
      completedAt: session.completedAt,
      model: prediction.model,
    });
    history.push({
      score: session.score,
      level: session.level,
      durationSeconds: session.durationSeconds,
    });
    histories.set(session.activity, history);
  });
  return decisions.reverse();
}
