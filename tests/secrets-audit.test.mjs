import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { findSecretViolations, getTrackedEnvFiles } from "../scripts/check-secrets.mjs";

const BASE_DIR = path.resolve(".");
const DIRS_TO_SCAN = ["app", "lib", "components", "public", "scripts", "tests", "voice", "hooks"];
const FILES_TO_SCAN = ["proxy.ts", "next.config.ts", "package.json", ".env.example", ".gitignore"];

test("secrets audit: no hardcoded API keys, private keys, or env fallback literals in source code", () => {
  const violations = [];

  for (const dir of DIRS_TO_SCAN) {
    const fullDir = path.join(BASE_DIR, dir);
    if (!fs.existsSync(fullDir)) continue;

    function walk(dirPath) {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile()) {
          try {
            const content = fs.readFileSync(fullPath, "utf8");
            violations.push(...findSecretViolations(fullPath, content, BASE_DIR));
          } catch {
            // Skip unreadable files
          }
        }
      }
    }
    walk(fullDir);
  }

  for (const file of FILES_TO_SCAN) {
    const fullFile = path.join(BASE_DIR, file);
    if (fs.existsSync(fullFile)) {
      const content = fs.readFileSync(fullFile, "utf8");
      violations.push(...findSecretViolations(fullFile, content, BASE_DIR));
    }
  }

  assert.equal(
    violations.length,
    0,
    `Hardcoded secrets or fallback literals found: ${JSON.stringify(violations, null, 2)}`
  );
});

test("secrets audit: env-fallback-literal pattern blocks FAST2SMS-style fallbacks", () => {
  const sampleFallback = [
    'const k = process.env.FAST2SMS_API_KEY || "ab12cd34ef56gh78ij90";',
  ].join("\n");
  const detected = findSecretViolations(
    path.join(BASE_DIR, "lib/sample-check.ts"),
    sampleFallback,
    BASE_DIR
  );
  assert.equal(detected.length, 1);
  assert.equal(detected[0].pattern, "Env Fallback Secret Literal");

  const safeUrlFallback = 'const url = process.env.NEXT_PUBLIC_APP_URL || "https://neurovia-care.vercel.app";';
  const safeDetected = findSecretViolations(
    path.join(BASE_DIR, "lib/sample-check.ts"),
    safeUrlFallback,
    BASE_DIR
  );
  assert.equal(safeDetected.length, 0);
});

test("environment variable security: sensitive secrets are not prefixed with NEXT_PUBLIC_", () => {
  const envExample = fs.readFileSync(path.join(BASE_DIR, ".env.example"), "utf8");
  const lines = envExample.split("\n");

  const sensitiveKeywords = ["SECRET", "SERVICE", "PRIVATE", "PASSWORD", "TOKEN"];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const varName = trimmed.split("=")[0].trim();

    if (varName.startsWith("NEXT_PUBLIC_")) {
      for (const keyword of sensitiveKeywords) {
        assert.ok(
          !varName.toUpperCase().includes(keyword),
          `Sensitive variable ${varName} must NOT be prefixed with NEXT_PUBLIC_`
        );
      }
    }
  }
});

test("git security: sensitive files ignored and no .env* file other than .env.example is tracked", () => {
  const gitignore = fs.readFileSync(path.join(BASE_DIR, ".gitignore"), "utf8");

  assert.match(gitignore, /\.env\*/, ".gitignore must ignore .env*");
  assert.match(gitignore, /\.vercel/, ".gitignore must ignore .vercel");
  assert.match(gitignore, /\*\.pem/, ".gitignore must ignore *.pem");
  assert.match(gitignore, /\*\.key/, ".gitignore must ignore *.key");

  const trackedEnvFiles = getTrackedEnvFiles(BASE_DIR);
  assert.deepEqual(
    trackedEnvFiles,
    [],
    `Disallowed .env* files tracked in git index: ${trackedEnvFiles.join(", ")}`
  );

  // Also ensure .env.local itself is never tracked
  const trackedLocal = execSync("git ls-files .env.local", { encoding: "utf8" }).trim();
  assert.equal(trackedLocal, "", ".env.local must NOT be tracked in git index");
});

test("SOS fallback: missing FAST2SMS_API_KEY does not crash and provides direct WhatsApp and phone links", async () => {
  const { dispatchSosAlert } = await import("../lib/safety/sos.ts");

  const originalKey = process.env.FAST2SMS_API_KEY;
  delete process.env.FAST2SMS_API_KEY;

  try {
    const result = await dispatchSosAlert({
      patientName: "Elder Patient",
      patientCode: "NV-TEST-001",
      caregiverName: "Caregiver John",
      caregiverPhone: "9876543210",
      emergencyPhone: "9876543211",
      latitude: 26.1445,
      longitude: 91.7362,
    });

    assert.equal(result.ok, true, "SOS dispatch must succeed even without SMS key");
    assert.equal(result.sentSilently, false, "Must not claim silent SMS dispatch when no key is set");
    assert.ok(result.whatsappDirectUrl.includes("wa.me/919876543211"), "Must provide direct wa.me URL");
    assert.ok(result.phoneDialerUrl.includes("tel:+919876543211"), "Must provide tel dialer URL");
    assert.ok(result.mapsUrl.includes("26.1445"), "Must include valid coordinates");
  } finally {
    if (originalKey) {
      process.env.FAST2SMS_API_KEY = originalKey;
    }
  }
});
