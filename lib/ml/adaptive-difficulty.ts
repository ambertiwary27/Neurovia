import model from "./models/adaptive-rf-v1.json";

export type PerformanceSample = {
  score: number;
  level: number;
  durationSeconds: number;
};

export type DifficultyPrediction = {
  nextLevel: number;
  delta: -1 | 0 | 1 | 2;
  confidence: number;
  label: "lighter" | "steady" | "harder" | "challenge";
  reason: string;
  model: string;
};

type ExportedTree = {
  childrenLeft: number[];
  childrenRight: number[];
  feature: number[];
  threshold: number[];
  values: number[][];
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function treeVote(tree: ExportedTree, features: number[]) {
  let node = 0;
  while (tree.childrenLeft[node] !== -1) {
    const feature = tree.feature[node];
    node =
      features[feature] <= tree.threshold[node]
        ? tree.childrenLeft[node]
        : tree.childrenRight[node];
  }
  const values = tree.values[node];
  const winningIndex = values.indexOf(Math.max(...values));
  return Number(model.classes[winningIndex]) as -1 | 0 | 1 | 2;
}

export function predictDifficulty(input: {
  currentScore: number;
  currentLevel: number;
  durationSeconds: number;
  plays: number;
  history: PerformanceSample[];
}): DifficultyPrediction {
  const recent = input.history.slice(0, 5);
  const recentAverage = recent.length
    ? recent.reduce((sum, item) => sum + item.score, 0) / recent.length
    : input.currentScore;
  const previousAverage = input.history.slice(5, 10);
  const olderAverage = previousAverage.length
    ? previousAverage.reduce((sum, item) => sum + item.score, 0) /
      previousAverage.length
    : recentAverage;
  const trend = recentAverage - olderAverage;
  const features = [
    clamp(input.currentScore, 0, 100),
    clamp(recentAverage, 0, 100),
    clamp(trend, -45, 45),
    clamp(input.durationSeconds, 0, 600),
    clamp(input.plays, 0, 500),
    clamp(input.currentLevel, 1, 50),
  ];
  const votes = (model.trees as ExportedTree[]).map((tree) =>
    treeVote(tree, features),
  );
  const counts = new Map<number, number>();
  votes.forEach((vote) => counts.set(vote, (counts.get(vote) || 0) + 1));
  const delta = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || b[0] - a[0],
  )[0][0] as -1 | 0 | 1 | 2;
  const safeDelta = input.currentLevel === 1 && delta < 0 ? 0 : delta;
  const nextLevel = clamp(input.currentLevel + safeDelta, 1, 50);
  const confidence = Math.round(
    ((counts.get(delta) || 0) / votes.length) * 100,
  );
  const label =
    safeDelta < 0
      ? "lighter"
      : safeDelta === 0
        ? "steady"
        : safeDelta === 1
          ? "harder"
          : "challenge";
  const reason =
    safeDelta < 0
      ? "Recent accuracy and pace suggest a gentler practice level."
      : safeDelta === 0
        ? "The current level is the best fit for consistent practice."
        : safeDelta === 1
          ? "Strong recent accuracy supports one harder level."
          : "Excellent sustained performance supports a two-level challenge.";
  return {
    nextLevel,
    delta: safeDelta as -1 | 0 | 1 | 2,
    confidence,
    label,
    reason,
    model: model.name,
  };
}
