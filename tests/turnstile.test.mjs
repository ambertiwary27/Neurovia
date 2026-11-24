import test from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstileToken } from "../lib/server/turnstile.ts";

test("verifyTurnstileToken returns safe fallback when secret is unconfigured in development", async () => {
  const originalEnv = process.env.TURNSTILE_SECRET_KEY;
  const originalNodeEnv = process.env.NODE_ENV;
  try {
    delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = "development";

    const res = await verifyTurnstileToken("dummy-token");
    assert.equal(res.success, true);
    assert.equal(res.configured, false);
  } finally {
    if (originalEnv) process.env.TURNSTILE_SECRET_KEY = originalEnv;
    else delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = originalNodeEnv;
  }
});

test("verifyTurnstileToken fails closed in production if secret is unconfigured", async () => {
  const originalEnv = process.env.TURNSTILE_SECRET_KEY;
  const originalNodeEnv = process.env.NODE_ENV;
  try {
    delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = "production";

    const res = await verifyTurnstileToken("dummy-token");
    assert.equal(res.success, false);
    assert.equal(res.configured, false);
    assert.match(res.error, /unconfigured/i);
  } finally {
    if (originalEnv) process.env.TURNSTILE_SECRET_KEY = originalEnv;
    else delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = originalNodeEnv;
  }
});

test("verifyTurnstileToken rejects missing or blank tokens when secret is set", async () => {
  const originalEnv = process.env.TURNSTILE_SECRET_KEY;
  try {
    process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";

    const nullToken = await verifyTurnstileToken(null);
    assert.equal(nullToken.success, false);
    assert.match(nullToken.error, /challenge required/i);

    const emptyToken = await verifyTurnstileToken("   ");
    assert.equal(emptyToken.success, false);
    assert.match(emptyToken.error, /challenge required/i);
  } finally {
    if (originalEnv) process.env.TURNSTILE_SECRET_KEY = originalEnv;
    else delete process.env.TURNSTILE_SECRET_KEY;
  }
});
