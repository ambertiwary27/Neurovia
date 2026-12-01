import test from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";

test("payments security: anonymous payment creation returns 401", async () => {
  const res = await fetch("http://localhost:3000/api/subscription/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planId: "pro", interval: "monthly" }),
  });

  assert.equal(res.status, 401, "Anonymous user must be rejected with 401");
  const data = await res.json();
  assert.match(data.error, /sign in required/i);
});

test("payments security: anonymous payment verification returns 401", async () => {
  const res = await fetch("http://localhost:3000/api/subscription/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "order_1234567890",
      razorpay_payment_id: "pay_1234567890",
      razorpay_signature: "invalid_sig_123",
      planId: "pro",
      interval: "monthly",
    }),
  });

  assert.equal(res.status, 401, "Anonymous verification must be rejected with 401");
});

test("payments security: timingSafeEqual rejects forged and invalid signatures", () => {
  const secret = "test_razorpay_secret_key_12345";
  const orderId = "order_9876543210";
  const paymentId = "pay_9876543210";

  const validSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const forgedSignature = "a".repeat(64);

  const validBuf = Buffer.from(validSignature, "utf8");
  const forgedBuf = Buffer.from(forgedSignature, "utf8");

  assert.equal(crypto.timingSafeEqual(validBuf, validBuf), true, "Valid signature must match");
  assert.equal(crypto.timingSafeEqual(validBuf, forgedBuf), false, "Forged signature must be rejected");
});

test("webhook security: webhook rejects requests with missing or invalid signatures", async () => {
  // Missing signature
  const resNoSig = await fetch("http://localhost:3000/api/subscription/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event: "payment.captured" }),
  });

  assert.ok([400, 503].includes(resNoSig.status), "Missing signature must be rejected");

  // Invalid signature
  const resBadSig = await fetch("http://localhost:3000/api/subscription/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": "forged_signature_hex_1234567890",
    },
    body: JSON.stringify({ event: "payment.captured" }),
  });

  assert.ok([400, 503].includes(resBadSig.status), "Bad signature must be rejected");
});

test("entitlements: plan feature matrix enforces strict tier boundaries", async () => {
  const { getPlanFeatures } = await import("../lib/pricing.ts");

  const noneFeatures = getPlanFeatures("none");
  const normalFeatures = getPlanFeatures("normal");
  const liteFeatures = getPlanFeatures("lite");
  const proFeatures = getPlanFeatures("pro");

  // Unsubscribed
  assert.equal(noneFeatures.maxMemories, 0);
  assert.equal(noneFeatures.geofenceAlerts, false);
  assert.equal(noneFeatures.doctorPortal, false);
  assert.equal(noneFeatures.clinicalRiskEngine, false);

  // Normal tier
  assert.equal(normalFeatures.maxMemories, 5);
  assert.equal(normalFeatures.maxCaregiverAccounts, 1);
  assert.equal(normalFeatures.geofenceAlerts, false);
  assert.equal(normalFeatures.doctorPortal, false);
  assert.equal(normalFeatures.clinicalRiskEngine, false);

  // Lite tier
  assert.equal(liteFeatures.maxMemories, Infinity);
  assert.equal(liteFeatures.maxCaregiverAccounts, 3);
  assert.equal(liteFeatures.geofenceAlerts, true);
  assert.equal(liteFeatures.doctorPortal, false);
  assert.equal(liteFeatures.clinicalRiskEngine, false);

  // Pro tier
  assert.equal(proFeatures.maxMemories, Infinity);
  assert.equal(proFeatures.maxCaregiverAccounts, Infinity);
  assert.equal(proFeatures.geofenceAlerts, true);
  assert.equal(proFeatures.doctorPortal, true);
  assert.equal(proFeatures.clinicalRiskEngine, true);
  assert.equal(proFeatures.explainableAI, true);
});

test("entitlements: sanitizeClinicalAnalysisForPlan strips proprietary AI fields for non-Pro users", async () => {
  const { sanitizeClinicalAnalysisForPlan } = await import("../lib/server/entitlements.ts");

  const fullAnalysis = {
    patientEmail: "patient@example.com",
    sessionCount: 15,
    averageScore: 82,
    domainAverages: { memory: 80, attention: 85 },
    cdrAnalogScore: 0.5,
    cdrRiskTier: "Mild Cognitive Decline",
    longitudinalSlope: -0.042,
    clinicalRiskTimeline: [{ week: 1, score: 0.5 }],
    treeShapAttributions: [{ feature: "reactionTime", impact: 0.32 }],
  };

  // Normal tier: strips clinical risk and treeShap
  const sanitizedNormal = sanitizeClinicalAnalysisForPlan(fullAnalysis, "normal");
  assert.equal(sanitizedNormal.cdrAnalogScore, undefined);
  assert.equal(sanitizedNormal.clinicalRiskTimeline, undefined);
  assert.equal(sanitizedNormal.treeShapAttributions, undefined);
  assert.equal(sanitizedNormal.isGatedProFeature, true);
  assert.equal(sanitizedNormal.averageScore, 82);

  // Pro tier: retains all clinical analytics
  const sanitizedPro = sanitizeClinicalAnalysisForPlan(fullAnalysis, "pro");
  assert.equal(sanitizedPro.cdrAnalogScore, 0.5);
  assert.equal(sanitizedPro.treeShapAttributions.length, 1);
  assert.equal(sanitizedPro.isGatedProFeature, undefined);
});

test("entitlements: checkPlanEntitlement respects ENFORCE_PLANS mode", async () => {
  const { checkPlanEntitlement } = await import("../lib/server/entitlements.ts");

  const originalEnv = process.env.ENFORCE_PLANS;

  try {
    // 1. Log mode: would-be denial is logged but shouldBlock is false
    process.env.ENFORCE_PLANS = "log";
    const logCheck = checkPlanEntitlement("normal", "pro", "Telehealth Video");
    assert.equal(logCheck.allowed, false);
    assert.equal(logCheck.shouldBlock, false);

    // 2. On mode: restriction is strictly blocked
    process.env.ENFORCE_PLANS = "on";
    const onCheck = checkPlanEntitlement("normal", "pro", "Telehealth Video");
    assert.equal(onCheck.allowed, false);
    assert.equal(onCheck.shouldBlock, true);

    // 3. Pro user passes
    const proCheck = checkPlanEntitlement("pro", "pro", "Telehealth Video");
    assert.equal(proCheck.allowed, true);
    assert.equal(proCheck.shouldBlock, false);
  } finally {
    process.env.ENFORCE_PLANS = originalEnv;
  }
});
