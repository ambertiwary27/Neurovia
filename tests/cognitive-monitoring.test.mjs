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

test("normalizeGameSession generates standardized domain scores and raw metrics", async () => {
  const { normalizeGameSession } = await vite.ssrLoadModule("/lib/services/gameAnalyticsService.ts");
  const session = normalizeGameSession({
    activity: "Reaction Time",
    score: 82,
    level: 4,
    durationSeconds: 25,
    rawMetrics: {
      averageReactionTimeMs: 380,
      errors: 1,
      attempts: 5,
    },
  });

  assert.equal(session.activity, "Reaction Time");
  assert.equal(session.score, 82);
  assert.equal(session.reactionTimeMs, 380);
  assert.equal(session.errors, 1);
  assert.ok(session.cognitiveDomainScores.reaction_speed !== undefined);
  assert.ok(session.cognitiveDomainScores.reaction_speed > 60);
  assert.ok(session.cognitiveDomainScores.attention !== undefined);
});

test("validateDailyActivityInput validates and sanitizes caregiver input", async () => {
  const { validateDailyActivityInput } = await vite.ssrLoadModule("/lib/services/activityService.ts");
  const invalid = validateDailyActivityInput({
    activity_date: "invalid-date",
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.length > 0);

  const valid = validateDailyActivityInput({
    patient_email: "123e4567-e89b-12d3-a456-426614174000",
    caregiver_email: "123e4567-e89b-12d3-a456-426614174001",
    activity_date: "2026-09-18",
    sleep_quality: "Good",
    sleep_duration_hours: 8,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
    mood: "Cheerful",
    behaviour_notes: "Went for a morning walk",
  });

  assert.equal(valid.isValid, true);
  assert.equal(valid.sanitized?.activity_date, "2026-09-18");
  assert.equal(valid.sanitized?.sleep_quality, "Good");
  assert.equal(valid.sanitized?.medication_status, "Taken");
});

test("calculateActivityTrends correctly computes adherence and trends", async () => {
  const { calculateActivityTrends } = await vite.ssrLoadModule("/lib/services/activityService.ts");
  const logs = [
    {
      activity_date: "2026-09-16",
      sleep_quality: "Poor",
      sleep_duration_hours: 5,
      medication_status: "Taken",
      physical_activity_level: "Low",
      routine_completion: "Partially Completed",
      mood: "Restless",
      social_interaction: "Low",
      appetite: "Poor",
      behaviour_notes: "",
      patient_email: "p1",
      caregiver_email: "c1",
      created_at: "2026-09-16T10:00:00Z",
      updated_at: "2026-09-16T10:00:00Z",
    },
    {
      activity_date: "2026-09-17",
      sleep_quality: "Good",
      sleep_duration_hours: 8,
      medication_status: "Taken",
      physical_activity_level: "Moderate",
      routine_completion: "Completed",
      mood: "Happy",
      social_interaction: "Normal",
      appetite: "Normal",
      behaviour_notes: "",
      patient_email: "p1",
      caregiver_email: "c1",
      created_at: "2026-09-17T10:00:00Z",
      updated_at: "2026-09-17T10:00:00Z",
    },
  ];

  const trends = calculateActivityTrends(logs);
  assert.equal(trends.medicationAdherenceRate, 100);
  assert.equal(trends.averageSleepHours, 6.5);
  assert.equal(trends.sleepTrend.length, 2);
  assert.equal(trends.routineTrend.length, 2);
});

test("buildPatientFeatures calculates longitudinal slopes and rolling averages", async () => {
  const { buildPatientFeatures } = await vite.ssrLoadModule("/lib/ml/features.ts");
  const sessions = [
    {
      activity: "Mahjong Memories",
      score: 85,
      completed_at: "2026-09-10T10:00:00Z",
      cognitive_domain_scores: { memory: 85 },
      reaction_time_ms: 380,
    },
    {
      activity: "Pattern Recall",
      score: 80,
      completed_at: "2026-09-14T10:00:00Z",
      cognitive_domain_scores: { memory: 80 },
      reaction_time_ms: 410,
    },
    {
      activity: "Reaction Time",
      score: 75,
      completed_at: "2026-09-18T10:00:00Z",
      cognitive_domain_scores: { reaction_speed: 75 },
      reaction_time_ms: 450,
    },
  ];

  const activityLogs = [
    {
      activity_date: "2026-09-17",
      sleep_quality: "Good",
      sleep_duration_hours: 7.5,
      medication_status: "Taken",
      physical_activity_level: "Moderate",
      routine_completion: "Completed",
      mood: "Calm",
      social_interaction: "Normal",
      appetite: "Normal",
      behaviour_notes: "",
      patient_email: "p1",
      caregiver_email: "c1",
      created_at: "2026-09-17T10:00:00Z",
      updated_at: "2026-09-17T10:00:00Z",
    },
  ];

  const features = buildPatientFeatures(sessions, activityLogs, null, new Date("2026-09-18T12:00:00Z"));
  assert.ok(features.memory_30d_avg > 0);
  assert.ok(features.reaction_time_30d_avg > 0);
  assert.ok(features.sleep_30d_avg > 0);
  assert.equal(features.has_sufficient_data, true);
  assert.equal(features.total_game_sessions, 3);
});

test("explainPrediction generates TreeSHAP feature attributions and deterministic narrative", async () => {
  const { explainPrediction, CLINICAL_DISCLAIMER } = await vite.ssrLoadModule("/lib/ml/explainability.ts");
  const sampleFeatures = {
    memory_7d_avg: 60,
    memory_30d_avg: 68,
    memory_30d_slope: -0.25,
    attention_7d_avg: 65,
    attention_30d_avg: 70,
    attention_volatility: 8,
    reaction_time_7d_avg: 510,
    reaction_time_30d_avg: 440,
    reaction_time_trend: 70,
    accuracy_7d_avg: 70,
    accuracy_30d_avg: 75,
    accuracy_trend: -5,
    visuospatial_30d_avg: 70,
    language_30d_avg: 72,
    sleep_7d_avg: 45,
    sleep_30d_avg: 50,
    sleep_duration_30d_avg: 5.5,
    physical_activity_7d_avg: 35,
    physical_activity_30d_avg: 40,
    routine_completion_7d_avg: 45,
    routine_completion_30d_avg: 50,
    medication_adherence_30d: 85,
    game_participation_frequency: 3,
    daily_logging_consistency: 80,
    memory_vs_baseline: -12,
    reaction_vs_baseline: 60,
    accuracy_vs_baseline: -5,
    total_game_sessions: 12,
    total_activity_logs: 14,
    data_window_days: 30,
    has_sufficient_data: true,
  };

  const explanation = explainPrediction(sampleFeatures);
  assert.equal(explanation.method, "TreeSHAP");
  assert.ok(explanation.topFactors.length > 0);
  assert.ok(explanation.summary.includes("Neurovia detected"));
  assert.ok(!explanation.summary.includes("You have dementia"));
  assert.equal(explanation.disclaimer, CLINICAL_DISCLAIMER);
});

test("generateCognitiveAnalysis gates on insufficient data when sessions are scarce", async () => {
  const { generateCognitiveAnalysis } = await vite.ssrLoadModule("/lib/ml/cognitive-analysis.ts");
  const analysis = generateCognitiveAnalysis({
    patientId: "patient-1",
    gameSessions: [],
    activityLogs: [],
    baseline: null,
  });

  assert.equal(analysis.isSufficient, false);
  assert.ok(analysis.insufficiencyMessage?.includes("Not enough information yet"));
  assert.equal(analysis.riskLevel, "Low");
});
