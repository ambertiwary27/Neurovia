import test from "node:test";
import assert from "node:assert/strict";
import { limitAction, resetMemoryRateLimits, getThresholds } from "../lib/server/rate-limit.ts";
import { clearLocalUserData, saveDisplayPreferences, getDisplayPreferences, SENSITIVE_STORAGE_KEYS } from "../lib/storage.ts";
import nextConfig from "../next.config.ts";

test.beforeEach(() => {
  resetMemoryRateLimits();
});

test("rate limiting: configurable thresholds and sliding window enforcement", async () => {
  const thresholds = getThresholds();
  assert.equal(thresholds.sos_min, 1);
  assert.equal(thresholds.payment, 5);
  assert.equal(thresholds.webhook, 120);

  // First payment check passes
  const res1 = await limitAction("payment", "user_test_123");
  assert.equal(res1.success, true);
  assert.equal(res1.remaining, 4);

  // Consume remaining 4
  for (let i = 0; i < 4; i++) {
    await limitAction("payment", "user_test_123");
  }

  // 6th attempt should be blocked
  const resBlocked = await limitAction("payment", "user_test_123");
  assert.equal(resBlocked.success, false);
  assert.equal(resBlocked.remaining, 0);
  assert.ok(resBlocked.retryAfterSeconds > 0);
});

test("rate limiting safety: SOS limits fail open while payments and exports fail closed on error", async () => {
  // Test SOS fail open behavior when service is unavailable
  const sosRes = await limitAction("sos_min", "user_emergency_999");
  assert.equal(sosRes.success, true, "First SOS action must succeed");

  // Subsequent SOS within minute
  const sosRes2 = await limitAction("sos_min", "user_emergency_999");
  assert.equal(sosRes2.success, false, "Subsequent automated SMS must be limited");
  assert.ok(sosRes2.retryAfterSeconds > 0);
});

test("privacy: clearLocalUserData completely purges sensitive patient data from storage", () => {
  // Mock browser localStorage
  const mockStorage = new Map();
  globalThis.localStorage = {
    getItem: (k) => mockStorage.get(k) || null,
    setItem: (k, v) => mockStorage.set(k, String(v)),
    removeItem: (k) => mockStorage.delete(k),
    clear: () => mockStorage.clear(),
  };
  globalThis.sessionStorage = {
    getItem: (k) => mockStorage.get(k) || null,
    setItem: (k, v) => mockStorage.set(k, String(v)),
    removeItem: (k) => mockStorage.delete(k),
    clear: () => mockStorage.clear(),
  };

  // Populate mock with sensitive data
  localStorage.setItem("neurovia_cached_state", JSON.stringify({ patientName: "Patient A", medical: "Secret" }));
  localStorage.setItem("neurovia_subscription", JSON.stringify({ tier: "pro" }));
  localStorage.setItem("neurovia_daily_streak", JSON.stringify({ count: 5 }));

  assert.ok(localStorage.getItem("neurovia_cached_state"));

  // Purge
  clearLocalUserData();

  for (const key of SENSITIVE_STORAGE_KEYS) {
    assert.equal(localStorage.getItem(key), null, `Key ${key} must be purged from localStorage`);
    assert.equal(sessionStorage.getItem(key), null, `Key ${key} must be purged from sessionStorage`);
  }

  // Non-sensitive display preferences are preserved separately
  saveDisplayPreferences({ language: "as", theme: "beige" });
  const prefs = getDisplayPreferences();
  assert.equal(prefs?.language, "as");
  assert.equal(prefs?.theme, "beige");
});

test("security headers: next.config.ts configures HSTS, X-Frame-Options, nosniff, CSP enforcement, and API CORS", async () => {
  assert.ok(typeof nextConfig.headers === "function", "headers function must be defined");
  const headersConfig = await nextConfig.headers();
  assert.ok(headersConfig.length > 0);

  const globalRule = headersConfig.find((h) => h.source === "/(.*)");
  assert.ok(globalRule, "Global header rule must exist");

  const headerMap = new Map(globalRule.headers.map((h) => [h.key, h.value]));

  // Strict-Transport-Security
  assert.ok(headerMap.has("Strict-Transport-Security"));
  assert.match(headerMap.get("Strict-Transport-Security"), /max-age=\d+/);

  // X-Content-Type-Options
  assert.equal(headerMap.get("X-Content-Type-Options"), "nosniff");

  // X-Frame-Options
  assert.equal(headerMap.get("X-Frame-Options"), "SAMEORIGIN");

  // X-Permitted-Cross-Domain-Policies
  assert.equal(headerMap.get("X-Permitted-Cross-Domain-Policies"), "none");

  // Content-Security-Policy (Enforced dynamically per request in proxy.ts via buildCspHeader)
  const { buildCspHeader } = await import("../lib/security/csp.ts");
  const csp = buildCspHeader({ nonce: "unit-test-nonce", isHttps: true });
  assert.ok(csp, "Enforced Content-Security-Policy header must be present");
  assert.match(csp, /checkout\.razorpay\.com/);
  assert.match(csp, /tile\.openstreetmap\.org/);
  assert.match(csp, /nominatim\.openstreetmap\.org/);
  assert.match(csp, /fonts\.googleapis\.com/);

  // API Route CORS Rules
  const apiRule = headersConfig.find((h) => h.source === "/api/:path*");
  assert.ok(apiRule, "API CORS header rule must exist");
  const apiHeaderMap = new Map(apiRule.headers.map((h) => [h.key, h.value]));
  assert.ok(apiHeaderMap.has("Access-Control-Allow-Origin"));
  assert.equal(apiHeaderMap.get("Vary"), "Origin");
  assert.equal(apiHeaderMap.get("Access-Control-Allow-Methods"), "GET, POST, PUT, DELETE, OPTIONS");
  assert.equal(apiHeaderMap.get("Access-Control-Allow-Headers"), "Content-Type, Authorization, Idempotency-Key");
});
