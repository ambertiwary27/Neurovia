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

test("classifyCognitiveRisk correctly maps scores to clinical CDR analogs", async () => {
  const { classifyCognitiveRisk } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  // CDR 0 Analog (Healthy / Low Risk)
  const healthy = classifyCognitiveRisk(90, 92, 88, 5);
  assert.equal(healthy.riskLevel, "Low Risk");
  assert.ok(healthy.riskScore <= 28);
  assert.match(healthy.clinicalStage, /CDR 0 Analog/i);

  // CDR 0.5 Analog (Mild Cognitive Impairment pattern)
  const mci = classifyCognitiveRisk(65, 55, 75, 12);
  assert.equal(mci.riskLevel, "Moderate Risk");
  assert.ok(mci.riskScore > 28 && mci.riskScore <= 58);
  assert.match(mci.clinicalStage, /CDR 0.5 Analog/i);

  // CDR 1+ Analog (Elevated Functional Deficit)
  const elevated = classifyCognitiveRisk(40, 38, 42, 22);
  assert.equal(elevated.riskLevel, "High Risk");
  assert.ok(elevated.riskScore > 58);
  assert.match(elevated.clinicalStage, /CDR 1\+ Analog/i);
});

test("classifyCognitiveRisk adds penalties for domain divergence and volatility", async () => {
  const { classifyCognitiveRisk } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  const baseline = classifyCognitiveRisk(70, 70, 70, 5);
  // High attention relative to memory (attention - memory > 16) is a clinical MCI marker
  const memoryDrop = classifyCognitiveRisk(70, 58, 82, 5);
  assert.ok(memoryDrop.riskScore > baseline.riskScore);

  // High volatility (fatigue / erratic responses)
  const volatile = classifyCognitiveRisk(70, 70, 70, 25);
  assert.ok(volatile.riskScore > baseline.riskScore);
});

test("buildClinicalRiskTimeline correctly classifies the specified longitudinal trajectory", async () => {
  const { buildClinicalRiskTimeline } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  // Simulate 4 months of progression matching the user prompt:
  // Month 1 → High Risk
  // Month 2 → High Risk (slight improvement)
  // Month 3 → Moderate Risk (improved)
  // Month 4 → Low Risk (significant improvement)
  const sessions = [
    // Month 1: Jan 2026 (Scores around 30 -> High Risk)
    { score: 30, completedAt: "2026-01-05T10:00:00Z", activity: "Family Recognition" },
    { score: 32, completedAt: "2026-01-15T11:00:00Z", activity: "Reaction Time" },
    { score: 34, completedAt: "2026-01-25T14:00:00Z", activity: "Pattern Recall" },

    // Month 2: Feb 2026 (Scores around 40 -> High Risk with slight improvement)
    { score: 38, completedAt: "2026-02-05T10:00:00Z", activity: "Family Recognition" },
    { score: 40, completedAt: "2026-02-15T11:00:00Z", activity: "Reaction Time" },
    { score: 42, completedAt: "2026-02-25T14:00:00Z", activity: "Pattern Recall" },

    // Month 3: Mar 2026 (Scores around 68 -> Moderate Risk, improved)
    { score: 66, completedAt: "2026-03-05T10:00:00Z", activity: "Family Recognition" },
    { score: 68, completedAt: "2026-03-15T11:00:00Z", activity: "Reaction Time" },
    { score: 70, completedAt: "2026-03-25T14:00:00Z", activity: "Pattern Recall" },

    // Month 4: Apr 2026 (Scores around 90 -> Low Risk, significant improvement)
    { score: 88, completedAt: "2026-04-05T10:00:00Z", activity: "Family Recognition" },
    { score: 92, completedAt: "2026-04-15T11:00:00Z", activity: "Reaction Time" },
    { score: 94, completedAt: "2026-04-25T14:00:00Z", activity: "Pattern Recall" },
  ];

  const report = buildClinicalRiskTimeline(sessions, "monthly");

  assert.equal(report.timeline.length, 4);

  // Month 1
  assert.equal(report.timeline[0].riskLevel, "High Risk");
  assert.equal(report.timeline[0].trendDescription, "Month 1 → High Risk");

  // Month 2
  assert.equal(report.timeline[1].riskLevel, "High Risk");
  assert.equal(report.timeline[1].trend, "Improving / Risk Decreasing");
  assert.equal(report.timeline[1].trendDescription, "Month 2 → High Risk (slight improvement)");

  // Month 3
  assert.equal(report.timeline[2].riskLevel, "Moderate Risk");
  assert.equal(report.timeline[2].trend, "Improving / Risk Decreasing");
  assert.equal(report.timeline[2].trendDescription, "Month 3 → Moderate Risk (improved)");

  // Month 4
  assert.equal(report.timeline[3].riskLevel, "Low Risk");
  assert.equal(report.timeline[3].trend, "Improving / Risk Decreasing");
  assert.equal(report.timeline[3].trendDescription, "Month 4 → Low Risk (significant improvement)");

  // Latest status summary
  assert.equal(report.currentLevel, "Low Risk");
  assert.equal(report.currentTrend, "Improving / Risk Decreasing");
  assert.equal(report.currentDescription, "Month 4 → Low Risk (significant improvement)");
  assert.ok(report.overallRiskDelta < 0, "Overall risk score should decrease significantly");
});

test("buildClinicalRiskTimeline supports weekly interval bucketing", async () => {
  const { buildClinicalRiskTimeline } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  const sessions = [
    { score: 45, completedAt: "2026-03-02T10:00:00Z", activity: "Family Recognition" },
    { score: 75, completedAt: "2026-03-10T10:00:00Z", activity: "Family Recognition" },
  ];

  const report = buildClinicalRiskTimeline(sessions, "weekly");
  assert.equal(report.timeline.length, 2);
  assert.equal(report.timeline[0].period, "Week 1");
  assert.equal(report.timeline[1].period, "Week 2");
});

test("clinical disclaimer text is present and conforms to non-diagnostic safety standards", async () => {
  const { CLINICAL_DISCLAIMER, buildClinicalRiskTimeline } = await vite.ssrLoadModule("/lib/ml/clinical-risk.ts");

  assert.ok(CLINICAL_DISCLAIMER.includes("OASIS-2"));
  assert.ok(CLINICAL_DISCLAIMER.includes("not medical diagnosis"));
  assert.ok(CLINICAL_DISCLAIMER.includes("functional progress"));

  const emptyReport = buildClinicalRiskTimeline([], "monthly");
  assert.equal(emptyReport.clinicalDisclaimer, CLINICAL_DISCLAIMER);
});
