import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  configFile: false,
  root: new URL("..", import.meta.url).pathname,
  resolve: { alias: { "@": new URL("..", import.meta.url).pathname } },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
});

after(async () => vite.close());

test("Client-side adaptive difficulty adapts level based on performance history", async () => {
  const { predictDifficulty } = await vite.ssrLoadModule("/lib/ml/adaptive-difficulty.ts");
  const { recommendGame } = await vite.ssrLoadModule("/lib/ml/recommendation.ts");

  // Predict difficulty based on recent performance
  const prediction = predictDifficulty({
    currentScore: 95,
    currentLevel: 2,
    durationSeconds: 35,
    plays: 5,
    history: [
      { score: 92, level: 2, durationSeconds: 40 },
      { score: 95, level: 2, durationSeconds: 35 },
      { score: 98, level: 2, durationSeconds: 30 },
    ],
  });

  assert.ok(prediction.nextLevel >= 2, "Strong performance should maintain or increase difficulty");
  assert.ok(prediction.confidence >= 0, "Confidence should be a non-negative number");

  // Recommendation engine picks appropriate game
  const games = ["Pattern Recall", "Memory Match", "Reaction Time", "Face & Name"];
  const recommendation = recommendGame(games, [
    { activity: "Pattern Recall", score: 95, completedAt: "2026-09-20T10:00:00Z" },
    { activity: "Memory Match", score: 85, completedAt: "2026-09-20T11:00:00Z" },
  ]);
  assert.ok(games.includes(recommendation.activity), "Recommended game must be in the game list");
});

test("Longitudinal cognitive time series computes accurately from local sessions", async () => {
  const { buildCognitiveSeries } = await vite.ssrLoadModule("/lib/ml/time-series.ts");

  const sessions = [
    { activity: "Memory Match", score: 80, completedAt: "2026-09-18T10:00:00Z" },
    { activity: "Pattern Recall", score: 85, completedAt: "2026-09-19T10:00:00Z" },
    { activity: "Reaction Time", score: 90, completedAt: "2026-09-20T10:00:00Z" },
  ];

  const series = buildCognitiveSeries(sessions);
  assert.equal(series.length, 3, "Should have 3 time-series points");
  assert.ok(series[0].movingAverage !== undefined, "Moving average should be computed");
  assert.ok(series[0].score >= 80 && series[0].score <= 90);
});

test("Clinical risk timeline computes client-side from offline sessions", async () => {
  const { buildClinicalRiskTimeline, classifyCognitiveRisk } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  const baselineRisk = classifyCognitiveRisk(88, 90, 85, 4);
  assert.equal(baselineRisk.riskLevel, "Low Risk");

  const sessions = [
    { score: 75, completedAt: "2026-08-01T00:00:00Z", activity: "Memory Match" },
    { score: 80, completedAt: "2026-08-15T00:00:00Z", activity: "Pattern Recall" },
    { score: 85, completedAt: "2026-09-01T00:00:00Z", activity: "Reaction Time" },
    { score: 90, completedAt: "2026-09-15T00:00:00Z", activity: "Face & Name" },
  ];

  const report = buildClinicalRiskTimeline(sessions, "monthly");
  assert.ok(Array.isArray(report.timeline), "Timeline should be an array of risk intervals");
  assert.ok(report.timeline.length > 0, "Timeline should have calculated intervals");
  assert.ok(report.currentRiskScore !== undefined, "Risk score should be defined");
});

test("Offline game session normalization assigns cognitive domains and metrics", async () => {
  const { normalizeGameSession } = await vite.ssrLoadModule("/lib/services/gameAnalyticsService.ts");

  const session = normalizeGameSession({
    activity: "Memory Match",
    score: 90,
    level: 3,
    durationSeconds: 45,
    rawMetrics: {
      errors: 1,
      moves: 12,
      accuracy: 0.92,
    },
  });

  assert.equal(session.activity, "Memory Match");
  assert.equal(session.score, 90);
  assert.equal(session.level, 3);
  assert.ok(session.cognitiveDomainScores, "Domain scores should be computed");
  assert.ok(session.cognitiveDomainScores.memory !== undefined);
  assert.ok(session.cognitiveDomainScores.visual_memory !== undefined);
});
