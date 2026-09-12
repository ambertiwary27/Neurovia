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

test("Random Forest increases difficulty for strong sustained performance", async () => {
  const { predictDifficulty } = await vite.ssrLoadModule("/lib/ml/adaptive-difficulty.ts");
  const result = predictDifficulty({
    currentScore: 96,
    currentLevel: 8,
    durationSeconds: 35,
    plays: 12,
    history: Array.from({ length: 8 }, () => ({ score: 91, level: 8, durationSeconds: 40 })),
  });
  assert.ok(result.nextLevel > 8);
  assert.equal(result.model, "Neurovia-RF-v1");
});

test("bandit explores an unplayed game", async () => {
  const { recommendGame } = await vite.ssrLoadModule("/lib/ml/recommendation.ts");
  const result = recommendGame(
    ["Mahjong Memories", "Word Trail"],
    [{ activity: "Mahjong Memories", score: 90, completedAt: new Date().toISOString() }],
  );
  assert.equal(result.activity, "Word Trail");
});

test("RAG retrieval keeps the relevant family memory", async () => {
  const { retrieveMemories } = await vite.ssrLoadModule("/lib/ml/rag.ts");
  const results = retrieveMemories("Who is Khushi?", [
    { id: "1", source: "family", name: "Khushi", relationship: "Sister", text: "Khushi is the patient's sister" },
    { id: "2", source: "memory", text: "A school celebration near the river" },
  ]);
  assert.equal(results[0].id, "1");
});

test("relationship questions return only the requested family members", async () => {
  const { retrieveMemories, directMemoryAnswer } = await vite.ssrLoadModule("/lib/ml/rag.ts");
  const documents = [
    { id: "1", source: "family", name: "Khushi", relationship: "Sister", text: "Khushi is the patient's sister" },
    { id: "2", source: "family", name: "Divya", relationship: "Eldest sister", text: "Divya is the patient's eldest sister" },
    { id: "3", source: "family", name: "Ramawati Devi", relationship: "Grandmother", text: "Ramawati Devi is the patient's grandmother" },
  ];
  const results = retrieveMemories("Who is my sister?", documents);
  const answer = directMemoryAnswer("Who is my sister?", results, "en");
  assert.deepEqual(results.map((item) => item.id), ["1", "2"]);
  assert.match(answer, /Khushi/);
  assert.match(answer, /Divya/);
  assert.doesNotMatch(answer, /Ramawati/);
});

test("unrelated questions do not expose all saved memories", async () => {
  const { retrieveMemories } = await vite.ssrLoadModule("/lib/ml/rag.ts");
  const results = retrieveMemories("What is the weather?", [
    { id: "1", source: "family", name: "Khushi", relationship: "Sister", text: "Khushi is the patient's sister" },
    { id: "2", source: "memory", title: "Wedding", text: "Wedding day in Delhi" },
  ]);
  assert.deepEqual(results, []);
});

test("decision history explains the model's level change", async () => {
  const { buildDecisionHistory } = await vite.ssrLoadModule("/lib/ml/decision-history.ts");
  const decisions = buildDecisionHistory([
    { id: 2, activity: "Word Scramble", score: 96, level: 2, durationSeconds: 32, completedAt: "2026-09-09T11:00:00.000Z" },
    { id: 1, activity: "Word Scramble", score: 92, level: 1, durationSeconds: 38, completedAt: "2026-09-09T10:00:00.000Z" },
  ]);
  assert.equal(decisions[0].id, 2);
  assert.ok(decisions[0].reason.length > 10);
  assert.ok(decisions[0].nextLevel >= decisions[0].playedLevel);
  assert.equal(decisions[0].model, "Neurovia-RF-v1");
});

test("time series calculates the rolling average", async () => {
  const { buildCognitiveSeries } = await vite.ssrLoadModule("/lib/ml/time-series.ts");
  const points = buildCognitiveSeries([
    { score: 80, completedAt: "2026-09-08T10:00:00.000Z" },
    { score: 60, completedAt: "2026-09-07T10:00:00.000Z" },
  ]);
  assert.deepEqual(points.map((point) => point.movingAverage), [60, 70]);
});

test("time series separates memory and attention game scores", async () => {
  const { buildCognitiveSeries } = await vite.ssrLoadModule("/lib/ml/time-series.ts");
  const points = buildCognitiveSeries([
    { activity: "Mahjong Memories", score: 90, completedAt: "2026-09-08T10:00:00.000Z" },
    { activity: "Reaction Time", score: 70, completedAt: "2026-09-08T11:00:00.000Z" },
  ]);
  assert.equal(points[0].memoryScore, 90);
  assert.equal(points[0].attentionScore, 70);
  assert.equal(points[0].score, 80);
});

test("geofence waits for reliable repeated readings before an alert", async () => {
  const { evaluateGeofence } = await vite.ssrLoadModule("/lib/safety/geofence.ts");
  const first = evaluateGeofence({ distanceMeters: 900, radiusMeters: 300, accuracyMeters: 20, now: "2026-09-10T10:00:00.000Z" });
  assert.equal(first.status, "checking");
  assert.equal(first.shouldAlert, false);
  const second = evaluateGeofence({ distanceMeters: 905, radiusMeters: 300, accuracyMeters: 22, previousInside: first.inside, previousOutsideStreak: first.outsideStreak, previousOutsideSince: first.outsideSince, now: "2026-09-10T10:00:05.000Z" });
  assert.equal(second.shouldAlert, false);
  const confirmed = evaluateGeofence({ distanceMeters: 910, radiusMeters: 300, accuracyMeters: 18, previousInside: second.inside, previousOutsideStreak: second.outsideStreak, previousOutsideSince: second.outsideSince, now: "2026-09-10T10:00:12.000Z" });
  assert.equal(confirmed.status, "outside");
  assert.equal(confirmed.shouldAlert, true);
});

test("geofence suppresses alerts when GPS accuracy is poor", async () => {
  const { evaluateGeofence } = await vite.ssrLoadModule("/lib/safety/geofence.ts");
  const result = evaluateGeofence({ distanceMeters: 1000, radiusMeters: 300, accuracyMeters: 500, now: "2026-09-10T10:00:00.000Z" });
  assert.equal(result.status, "low_accuracy");
  assert.equal(result.shouldAlert, false);
  assert.equal(result.inside, true);
});
