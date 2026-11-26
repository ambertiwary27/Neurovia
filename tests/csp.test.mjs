import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import nextConfig from "../next.config.ts";
import { buildCspHeader, generateNonce } from "../lib/security/csp.ts";

const BASE_DIR = path.resolve(".");

function parseCspDirectives(cspString) {
  const directives = new Map();
  for (const part of cspString.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...values] = trimmed.split(/\s+/);
    directives.set(name.toLowerCase(), values);
  }
  return directives;
}

test("CSP header enforces per-request nonces and drops unsafe-inline, unsafe-eval, unpkg.com, and server-only fast2sms", async () => {
  const nonceA = generateNonce();
  const nonceB = generateNonce();
  assert.notEqual(nonceA, nonceB, "Each request must receive a distinct nonce");
  assert.ok(nonceA.length >= 16, "Nonce must have sufficient entropy");

  const cspHttps = buildCspHeader({ nonce: nonceA, isHttps: true });
  const cspHttp = buildCspHeader({ nonce: nonceA, isHttps: false });

  assert.doesNotMatch(cspHttps, /unpkg\.com/i, "unpkg.com must not appear anywhere in CSP");
  assert.doesNotMatch(cspHttps, /fast2sms\.com/i, "Server-only fast2sms.com must not appear in connect-src");
  assert.doesNotMatch(cspHttps, /callmebot\.com/i, "Server-only callmebot.com must not appear in connect-src");
  assert.doesNotMatch(cspHttps, /api\.telegram\.org/i, "Server-only api.telegram.org must not appear in connect-src");

  const directives = parseCspDirectives(cspHttps);
  const scriptSrc = (directives.get("script-src") || []).join(" ");
  assert.ok(scriptSrc.includes(`'nonce-${nonceA}'`), "script-src must include per-request nonce");
  assert.ok(scriptSrc.includes("'strict-dynamic'"), "script-src must include 'strict-dynamic'");
  assert.ok(scriptSrc.includes("https://checkout.razorpay.com"), "script-src must include Razorpay checkout");
  assert.ok(!scriptSrc.includes("challenges.cloudflare.com"), "challenges.cloudflare.com belongs in frame-src/connect-src only");
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), "script-src must NOT contain 'unsafe-inline'");
  assert.ok(!scriptSrc.includes("'unsafe-eval'"), "script-src must NOT contain 'unsafe-eval'");

  assert.equal((directives.get("frame-ancestors") || []).join(" "), "'none'");
  assert.equal((directives.get("object-src") || []).join(" "), "'none'");
  assert.equal((directives.get("base-uri") || []).join(" "), "'self'");
  assert.equal((directives.get("form-action") || []).join(" "), "'self' https://wa.me");
  assert.ok(directives.has("upgrade-insecure-requests"), "HTTPS CSP must set upgrade-insecure-requests");
  assert.ok(!parseCspDirectives(cspHttp).has("upgrade-insecure-requests"), "Plain HTTP localhost skips upgrade-insecure-requests");

  // Verify next.config.ts no longer ships a weak CSP or unpkg.com
  const nextConfigText = fs.readFileSync(path.join(BASE_DIR, "next.config.ts"), "utf8");
  assert.doesNotMatch(nextConfigText, /unpkg\.com/i, "next.config.ts must not reference unpkg.com");

  const headerRules = await nextConfig.headers();
  for (const rule of headerRules) {
    for (const h of rule.headers) {
      if (h.key.toLowerCase().startsWith("content-security-policy")) {
        assert.fail("Static Content-Security-Policy must not remain in next.config.ts once enforced in proxy.ts");
      }
      assert.doesNotMatch(h.value, /unpkg\.com/i);
    }
  }

  // Verify proxy.ts enforces Content-Security-Policy (with CSP_REPORT_ONLY fallback support) and sets x-nonce
  const proxyText = fs.readFileSync(path.join(BASE_DIR, "proxy.ts"), "utf8");
  assert.match(proxyText, /generateNonce\(\)/);
  assert.match(proxyText, /buildCspHeader\(/);
  assert.match(proxyText, /requestHeaders\.set\("x-nonce",\s*nonce\)/);
  assert.match(proxyText, /process\.env\.CSP_REPORT_ONLY\s*===\s*"true"/);
  assert.match(proxyText, /headers\.set\(cspHeaderName,\s*cspHeader\)/);
  assert.doesNotMatch(proxyText, /'unsafe-inline'/);
  assert.doesNotMatch(proxyText, /'unsafe-eval'/);
  assert.doesNotMatch(proxyText, /unpkg\.com/i);
});
