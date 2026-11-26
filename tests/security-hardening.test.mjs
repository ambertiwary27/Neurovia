import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import nextConfig from "../next.config.ts";
import { checkAuthRateLimit, resetRateLimits } from "../lib/rate-limit.ts";

const BASE_DIR = path.resolve(".");
const LIVE_URL = process.env.SECURITY_TEST_BASE_URL || "http://localhost:3000";

async function canReachLiveServer() {
  try {
    const res = await fetch(`${LIVE_URL}/api/version`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

test("section 3: payment routes require sign-in, compute price on server, and block simulation in production or without flag", () => {
  const createOrderSrc = fs.readFileSync(
    path.join(BASE_DIR, "app/api/subscription/create-order/route.ts"),
    "utf8"
  );
  const verifySrc = fs.readFileSync(
    path.join(BASE_DIR, "app/api/subscription/verify/route.ts"),
    "utf8"
  );

  // Auth checks
  assert.match(createOrderSrc, /getAuthenticatedUser\(request\)[\s\S]*status:\s*401/);
  assert.match(verifySrc, /getAuthenticatedUser\(request\)[\s\S]*status:\s*401/);

  // Server-side price computation (never trusts client amount)
  assert.match(createOrderSrc, /getPrice\(planId,\s*interval\)/);
  assert.match(verifySrc, /getPrice\(planId,\s*interval\)/);

  // Simulation markers rejected unless ALLOW_PAYMENT_SIMULATION === "true" and NODE_ENV !== "production"
  assert.match(verifySrc, /order_sim_/);
  assert.match(verifySrc, /simulated_signature/);
  assert.match(verifySrc, /ALLOW_PAYMENT_SIMULATION\s*===\s*["']true["']/);
  assert.match(verifySrc, /process\.env\.NODE_ENV\s*===\s*["']production["']/);
  assert.match(verifySrc, /if\s*\(isProduction\s*\|\|\s*!allowSimulation\)[\s\S]*status:\s*403/);
});

test("section 3: every user-data /api/* route enforces authentication and rejects unauthenticated calls", async (t) => {
  const routesToCheck = [
    { method: "GET", path: "/api/state" },
    { method: "POST", path: "/api/state", body: {} },
    { method: "GET", path: "/api/media" },
    { method: "POST", path: "/api/media", body: {} },
    { method: "POST", path: "/api/assistant", body: { message: "hello" } },
    { method: "GET", path: "/api/cognitive-analysis" },
    { method: "GET", path: "/api/account/export" },
    { method: "POST", path: "/api/account/delete", body: {} },
    { method: "POST", path: "/api/notify", body: { whatsappEnabled: true } },
    { method: "GET", path: "/api/subscription/status" },
    { method: "POST", path: "/api/subscription/create-order", body: { planId: "pro", interval: "monthly" } },
    {
      method: "POST",
      path: "/api/subscription/verify",
      body: {
        razorpay_order_id: "order_sim_test",
        razorpay_payment_id: "pay_sim_test",
        razorpay_signature: "simulated_signature",
        planId: "pro",
      },
    },
  ];

  // Static structural check on source handlers regardless of running server
  const runtimeProtected = [
    "app/api/state/route.ts",
    "app/api/media/route.ts",
    "app/api/assistant/route.ts",
    "app/api/cognitive-analysis/route.ts",
    "app/api/account/export/route.ts",
    "app/api/account/delete/route.ts",
    "app/api/notify/route.ts",
  ];
  for (const rel of runtimeProtected) {
    const content = fs.readFileSync(path.join(BASE_DIR, rel), "utf8");
    assert.ok(
      content.includes("withRuntime(") || content.includes("getAuthenticatedUser("),
      `${rel} must enforce server authentication via withRuntime or getAuthenticatedUser`
    );
  }

  if (!(await canReachLiveServer())) {
    t.diagnostic(`Live server not reachable at ${LIVE_URL}; skipped live HTTP 401 probe.`);
    return;
  }

  for (const route of routesToCheck) {
    const res = await fetch(`${LIVE_URL}${route.path}`, {
      method: route.method,
      headers: route.body ? { "Content-Type": "application/json" } : undefined,
      body: route.body ? JSON.stringify(route.body) : undefined,
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(
      res.status,
      401,
      `Unauthenticated ${route.method} ${route.path} returned ${res.status}, expected 401`
    );
  }
});

test("section 3 & 4: public env variable names check passes with zero sensitive NEXT_PUBLIC_* names", () => {
  const output = execSync("node scripts/check-public-env.mjs", {
    cwd: BASE_DIR,
    encoding: "utf8",
  });
  assert.match(output, /0 forbidden NEXT_PUBLIC_\* names/);
});

test("section 4: API CORS sets single exact origin (never *) and Vary: Origin", async () => {
  const headersConfig = await nextConfig.headers();
  const apiRule = headersConfig.find((h) => h.source === "/api/:path*");
  assert.ok(apiRule, "/api/:path* CORS rule must exist");

  const map = new Map(apiRule.headers.map((h) => [h.key, h.value]));
  const origin = map.get("Access-Control-Allow-Origin");
  assert.ok(origin && origin !== "*", "Access-Control-Allow-Origin must be an exact origin and never *");
  assert.doesNotMatch(origin, /\*/);
  assert.match(origin, /^https?:\/\/[^,\s]+$/);
  assert.equal(map.get("Vary"), "Origin");
});

test("section 4: auth and create-order enforce per-IP & per-account rate limits and warn when Upstash is missing", () => {
  resetRateLimits();
  const origWarn = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args.join(" "));
  try {
    const ip = "198.51.100.42";
    const account = "rate-test@example.com";
    for (let i = 0; i < 6; i++) {
      checkAuthRateLimit({ ip, account });
    }
    const blocked = checkAuthRateLimit({ ip, account });
    assert.equal(blocked.allowed, false, "Auth rate limiter must enforce per-account limit");
  } finally {
    console.warn = origWarn;
    resetRateLimits();
  }

  for (const rel of [
    "app/api/auth/login/route.ts",
    "app/api/auth/signup/route.ts",
    "app/api/auth/reset-password/route.ts",
  ]) {
    const src = fs.readFileSync(path.join(BASE_DIR, rel), "utf8");
    assert.match(src, /checkAuthRateLimit\(\s*\{\s*ip,\s*account:\s*email\s*\}\)/, `${rel} must call checkAuthRateLimit with ip & email`);
  }

  const createOrderSrc = fs.readFileSync(
    path.join(BASE_DIR, "app/api/subscription/create-order/route.ts"),
    "utf8"
  );
  assert.match(createOrderSrc, /limitAction\("payment",\s*`ip:\$\{ip\}`\)/);
  assert.match(createOrderSrc, /limitAction\("payment",\s*`user:\$\{user\.id\}`\)/);

  const serverRateLimitSrc = fs.readFileSync(
    path.join(BASE_DIR, "lib/server/rate-limit.ts"),
    "utf8"
  );
  assert.match(serverRateLimitSrc, /warnInMemoryFallbackOnce/);
  assert.match(serverRateLimitSrc, /UPSTASH_REDIS_REST_URL/);
});
