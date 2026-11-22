import test from "node:test";
import assert from "node:assert/strict";
import {
  getRateLimitConfig,
  classifyEndpoint,
  checkPublicRateLimit,
  checkAuthedRateLimit,
  checkAuthRateLimit,
  recordAuthFailure,
  recordAuthSuccess,
  calculateBackoffMs,
  resetRateLimits,
  checkRequestRateLimit,
} from "../lib/rate-limit.ts";

test.beforeEach(() => {
  resetRateLimits();
});

test("rate limit thresholds are fully configurable via environment variables with sensible defaults", () => {
  // Test default configuration
  const defaultConfig = getRateLimitConfig();
  assert.equal(defaultConfig.authIpMax, 10, "Default auth IP limit should be 10");
  assert.equal(defaultConfig.authIpWindowSeconds, 60, "Default auth IP window should be 60s");
  assert.equal(defaultConfig.authAccountMax, 5, "Default auth account limit should be 5");
  assert.equal(defaultConfig.authAccountWindowSeconds, 300, "Default auth account window should be 300s");
  assert.equal(defaultConfig.authBackoffBaseSeconds, 15, "Default backoff base should be 15s");
  assert.equal(defaultConfig.authBackoffFactor, 2, "Default backoff factor should be 2");
  assert.equal(defaultConfig.authBackoffMaxSeconds, 900, "Default backoff cap should be 900s (15 min)");
  assert.equal(defaultConfig.publicMax, 60, "Default public endpoint limit should be 60");
  assert.equal(defaultConfig.publicWindowSeconds, 60, "Default public window should be 60s");
  assert.equal(defaultConfig.authedMax, 240, "Default authed user limit should be 240");
  assert.equal(defaultConfig.authedWindowSeconds, 60, "Default authed window should be 60s");

  // Test dynamic environment variable overrides
  const originalEnv = { ...process.env };
  try {
    process.env.RATE_LIMIT_AUTH_IP_MAX = "25";
    process.env.RATE_LIMIT_PUBLIC_MAX = "100";
    process.env.RATE_LIMIT_AUTHED_MAX = "500";
    process.env.RATE_LIMIT_AUTH_BACKOFF_BASE_SECONDS = "20";

    const customConfig = getRateLimitConfig();
    assert.equal(customConfig.authIpMax, 25, "Should reflect custom auth IP max");
    assert.equal(customConfig.publicMax, 100, "Should reflect custom public max");
    assert.equal(customConfig.authedMax, 500, "Should reflect custom authed max");
    assert.equal(customConfig.authBackoffBaseSeconds, 20, "Should reflect custom backoff base");
  } finally {
    process.env = originalEnv;
  }
});

test("classifyEndpoint distinguishes between auth routes, public endpoints, and authed actions", () => {
  // Auth routes
  assert.equal(classifyEndpoint("/api/auth/login", "POST"), "auth");
  assert.equal(classifyEndpoint("/api/auth/signup", "POST"), "auth");
  assert.equal(classifyEndpoint("/api/auth/reset-password", "POST"), "auth");
  assert.equal(classifyEndpoint("/auth", "POST"), "auth");
  assert.equal(classifyEndpoint("/auth", "GET"), "public");
  assert.equal(classifyEndpoint("/auth/callback", "GET"), "public");

  // Public endpoints
  assert.equal(classifyEndpoint("/api/subscription/create-order", "POST", false), "public");
  assert.equal(classifyEndpoint("/api/subscription/verify", "POST", false), "public");
  assert.equal(classifyEndpoint("/api/cognitive-analysis", "POST", false), "public");

  // Authenticated endpoints
  assert.equal(classifyEndpoint("/api/state", "GET", true), "authed");
  assert.equal(classifyEndpoint("/api/assistant", "POST", true), "authed");
  assert.equal(classifyEndpoint("/dashboard", "GET", false), "authed");
  assert.equal(classifyEndpoint("/dashboard/clinical", "GET", false), "authed");
});

test("public endpoints enforce moderate limits per IP and return 429 with Retry-After when exceeded", () => {
  const ip = "192.168.1.100";
  const now = Date.now();

  // Send 60 requests within window (allowed)
  for (let i = 0; i < 60; i++) {
    const res = checkPublicRateLimit(ip, now);
    assert.equal(res.allowed, true, `Request ${i + 1} should be allowed`);
    assert.equal(res.remaining, 59 - i);
    assert.ok(res.headers["X-RateLimit-Limit"]);
    assert.ok(res.headers["X-RateLimit-Remaining"]);
  }

  // 61st request exceeds moderate public limit
  const blocked = checkPublicRateLimit(ip, now);
  assert.equal(blocked.allowed, false, "61st request should be rejected");
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfter && blocked.retryAfter > 0, "Must provide retryAfter in seconds");
  assert.equal(blocked.headers["Retry-After"], String(blocked.retryAfter));
  assert.match(blocked.error || "", /rate limit exceeded/i);
});

test("authenticated user endpoints provide looser limits than public endpoints", () => {
  const userId = "user-caregiver-456";
  const now = Date.now();

  // Can send far more than public limit (60)
  for (let i = 0; i < 150; i++) {
    const res = checkAuthedRateLimit(userId, now);
    assert.equal(res.allowed, true, `Authed request ${i + 1} should succeed`);
  }

  const status = checkAuthedRateLimit(userId, now);
  assert.equal(status.allowed, true);
  assert.ok(status.limit >= 240, "Authed limit should be at least 240");
});

test("auth routes enforce strict per-IP rate limits to prevent credential stuffing", () => {
  const ip = "203.0.113.15";
  const now = Date.now();

  // 10 attempts allowed by default
  for (let i = 0; i < 10; i++) {
    const res = checkAuthRateLimit({ ip, account: `user${i}@example.com`, now });
    assert.equal(res.allowed, true, `Auth attempt ${i + 1} should be allowed`);
  }

  // 11th attempt from same IP blocked even with different account
  const blocked = checkAuthRateLimit({ ip, account: "different@example.com", now });
  assert.equal(blocked.allowed, false, "11th attempt from same IP must be rate-limited");
  assert.match(blocked.error || "", /too many authentication attempts from this ip/i);
  assert.ok(blocked.headers["Retry-After"]);
});

test("auth routes apply exponential backoff per-account rather than a hard lockout", () => {
  const account = "patient.smith@example.com";
  const ip = "198.51.100.22";
  const startTime = 1700000000000;

  // Attempts 1-4: Failed attempts record but do not lock out or back off
  for (let attempt = 1; attempt <= 4; attempt++) {
    const failure = recordAuthFailure(account, ip, startTime + attempt * 1000);
    assert.equal(failure.failures, attempt);
    assert.equal(failure.backoffActive, false, `Attempt ${attempt} should not trigger backoff`);
  }

  // Attempt 5: 5th consecutive failure triggers exponential backoff (base 15s)
  const failure5 = recordAuthFailure(account, ip, startTime + 5000);
  assert.equal(failure5.failures, 5);
  assert.equal(failure5.backoffActive, true, "5th failure must activate backoff");
  assert.equal(failure5.retryAfterSeconds, 15, "First backoff period must be 15 seconds");

  // Immediate retry during the 15-second backoff window is rejected with 429
  const checkDuringBackoff = checkAuthRateLimit({
    ip: "different-ip-attacker.com", // Even from another IP, account is backed off!
    account,
    now: startTime + 8000, // 3 seconds into 15s backoff
  });
  assert.equal(checkDuringBackoff.allowed, false);
  assert.equal(checkDuringBackoff.backoffActive, true);
  assert.equal(checkDuringBackoff.retryAfter, 12, "Should report remaining 12 seconds in backoff");
  assert.match(checkDuringBackoff.error || "", /exponential backoff active/i);

  // Attempt 6: Delay doubles from 15s to 30s (exponential factor 2)
  const failure6 = recordAuthFailure(account, ip, startTime + 25000);
  assert.equal(failure6.failures, 6);
  assert.equal(failure6.retryAfterSeconds, 30, "Second backoff period must double to 30s");

  // Attempt 7: Delay doubles from 30s to 60s
  const failure7 = recordAuthFailure(account, ip, startTime + 60000);
  assert.equal(failure7.failures, 7);
  assert.equal(failure7.retryAfterSeconds, 60, "Third backoff period must double to 60s");

  // Attempt 8: Delay doubles from 60s to 120s
  const failure8 = recordAuthFailure(account, ip, startTime + 130000);
  assert.equal(failure8.failures, 8);
  assert.equal(failure8.retryAfterSeconds, 120, "Fourth backoff period must double to 120s");
});

test("exponential backoff expires and permits retry once the backoff window elapses", () => {
  const account = "caregiver.doe@example.com";
  const ip = "10.0.0.50";
  const baseTime = 1700000000000;

  // Trigger 5 failures
  for (let i = 1; i <= 5; i++) {
    recordAuthFailure(account, ip, baseTime + i * 500);
  }

  // At 10s: still in 15s backoff window
  const checkEarly = checkAuthRateLimit({ ip, account, now: baseTime + 10000 });
  assert.equal(checkEarly.allowed, false, "Should still be in backoff at 10s");

  // At 20s: 15s backoff has expired, attempt is allowed (no permanent lockout!)
  const checkAfterExpiry = checkAuthRateLimit({ ip, account, now: baseTime + 20000 });
  assert.equal(checkAfterExpiry.allowed, true, "Should allow retry once backoff expires");
});

test("successful authentication clears failed attempt history and removes backoff", () => {
  const account = "family.reassurance@example.com";
  const ip = "10.0.0.75";
  const now = Date.now();

  // Fail 5 times to trigger backoff
  for (let i = 0; i < 5; i++) {
    recordAuthFailure(account, ip, now);
  }

  // Account is backed off
  const beforeSuccess = checkAuthRateLimit({ ip, account, now });
  assert.equal(beforeSuccess.allowed, false);

  // User remembers correct password and logs in successfully
  recordAuthSuccess(account, ip);

  // Failure count and backoff are reset immediately
  const afterSuccess = checkAuthRateLimit({ ip, account, now: now + 100 });
  assert.equal(afterSuccess.allowed, true, "Successful authentication must clear backoff");
});

test("checkRequestRateLimit routes correctly through the unified rate limit pipeline", () => {
  const ip = "172.16.0.40";

  // Auth endpoint check
  const authRes = checkRequestRateLimit({
    pathname: "/api/auth/login",
    ip,
    account: "test@example.com",
  });
  assert.equal(authRes.allowed, true);
  assert.equal(authRes.limit, 10);

  // Public endpoint check
  const pubRes = checkRequestRateLimit({
    pathname: "/api/subscription/create-order",
    ip,
    isAuthenticated: false,
  });
  assert.equal(pubRes.allowed, true);
  assert.equal(pubRes.limit, 60);

  // Authenticated user check
  const userRes = checkRequestRateLimit({
    pathname: "/api/state",
    ip,
    userId: "patient-user-123",
    isAuthenticated: true,
  });
  assert.equal(userRes.allowed, true);
  assert.equal(userRes.limit, 240);
});
