import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstileToken } from "../lib/server/turnstile.ts";

const DUMMY_PASS_SECRET = "1x0000000000000000000000000000000AA";
const DUMMY_FAIL_SECRET = "2x0000000000000000000000000000000AA";

describe("Cloudflare Turnstile Verification", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    process.env = { ...origEnv };
    delete process.env.TURNSTILE_REQUIRED;
  });

  afterEach(() => {
    process.env = { ...origEnv };
    globalThis.fetch = origFetch;
  });

  it("fails closed in production with friendly message when secret is missing", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = "production";

    const res = await verifyTurnstileToken("some-token", "1.2.3.4");
    assert.equal(res.success, false);
    assert.equal(res.configured, false);
    assert.equal(res.error, "Sign-in is temporarily unavailable. Please try again later.");
    assert.ok(!res.error?.includes("TURNSTILE_SECRET_KEY"));
  });

  it("rejects missing or blank tokens when secret is set", async () => {
    process.env.TURNSTILE_SECRET_KEY = DUMMY_PASS_SECRET;

    const emptyRes = await verifyTurnstileToken("", "1.2.3.4");
    assert.equal(emptyRes.success, false);
    assert.equal(emptyRes.configured, true);

    const nullRes = await verifyTurnstileToken(null, "1.2.3.4");
    assert.equal(nullRes.success, false);
    assert.equal(nullRes.configured, true);
  });

  it("verifies valid dummy token against siteverify and forwards remoteip", async () => {
    process.env.TURNSTILE_SECRET_KEY = DUMMY_PASS_SECRET;
    let calledUrl = "";
    let calledBody = "";

    globalThis.fetch = async (input, init) => {
      calledUrl = String(input);
      calledBody = String(init?.body || "");
      return new Response(JSON.stringify({ success: true, hostname: "neurovia-care.vercel.app" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const res = await verifyTurnstileToken("dummy-token-pass", "203.0.113.10");
    assert.equal(calledUrl, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.match(calledBody, /secret=1x0000000000000000000000000000000AA/);
    assert.match(calledBody, /response=dummy-token-pass/);
    assert.match(calledBody, /remoteip=203\.0\.113\.10/);
    assert.equal(res.success, true);
    assert.equal(res.configured, true);
  });

  it("fails when Cloudflare siteverify rejects token", async () => {
    process.env.TURNSTILE_SECRET_KEY = DUMMY_FAIL_SECRET;

    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({ success: false, "error-codes": ["invalid-input-response"] }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const res = await verifyTurnstileToken("dummy-token-fail", "203.0.113.10");
    assert.equal(res.success, false);
    assert.equal(res.configured, true);
    assert.deepEqual(res.errorCodes, ["invalid-input-response"]);
  });

  it("handles Cloudflare timeout without crashing and fails closed", async () => {
    process.env.TURNSTILE_SECRET_KEY = DUMMY_PASS_SECRET;

    globalThis.fetch = async () => {
      const err = new Error("The operation timed out");
      err.name = "TimeoutError";
      throw err;
    };

    const res = await verifyTurnstileToken("dummy-token-timeout", "203.0.113.10");
    assert.equal(res.success, false);
    assert.equal(res.configured, true);
    assert.equal(res.error, "Sign-in is temporarily unavailable. Please try again later.");
  });

  it("skips verification only when TURNSTILE_REQUIRED=false", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    process.env.NODE_ENV = "production";
    process.env.TURNSTILE_REQUIRED = "false";

    const res = await verifyTurnstileToken("", "1.2.3.4");
    assert.equal(res.success, true);
    assert.equal(res.configured, false);
  });
});
