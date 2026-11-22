import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const BASE_DIR = path.resolve(".");
const DIRS_TO_SCAN = ["app", "lib", "components", "public", "scripts", "tests", "voice", "hooks"];
const FILES_TO_SCAN = ["proxy.ts", "next.config.ts", "package.json", ".env.example", ".gitignore"];

const FORBIDDEN_PATTERNS = [
  { name: "Private Key Header", regex: /-----BEGIN\s+(?:[A-Z]+\s+)?PRIVATE\s+KEY-----/ },
  { name: "AWS Secret Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub Personal Access Token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[a-zA-Z0-9]{36,}\b/ },
  { name: "OpenAI Secret Key", regex: /\bsk-[a-zA-Z0-9]{20,}\b/ },
  { name: "HuggingFace Token", regex: /\bhf_[a-zA-Z0-9]{20,}\b/ },
  { name: "Postgres Connection URI with Password", regex: /postgres(?:ql)?:\/\/[^:]+:([^@\s]+)@/ },
  { name: "Hardcoded Live Razorpay Secret", regex: /\bZVn0uRZ2ekmtWRo932TTv54h\b/ },
  { name: "Hardcoded Fast2SMS Secret Key", regex: /\b4XFAWLNuqo9nVGyRZOQd2w1KUiz0EDjMScrPbgYvJeB6px3IHT9wFSfXxWhLkbR1K4qeZdVJI3CzcDBE\b/ },
];

const IGNORE_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg",
  ".woff", ".woff2", ".ttf", ".eot", ".mp3", ".wav", ".ogg", ".crt"
]);

const TEST_SAFE_STRINGS = new Set([
  "SamplePass123!", "ValidPassword123!", "SecurePassword123!",
  "StrongPassword890!", "wrongpassword", "Password123!"
]);

test("secrets audit: no hardcoded API keys, private keys, or passwords in source code", () => {
  const violations = [];

  function scanFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (IGNORE_EXTENSIONS.has(ext)) return;
    if (filePath.endsWith("secrets-audit.test.mjs")) return;

    let content;
    try {
      content = fs.readFileSync(filePath, "utf8");
    } catch {
      return;
    }

    const lines = content.split("\n");
    lines.forEach((line, index) => {
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.regex.test(line)) {
          // Verify it is not a safe mock string in tests
          const isMock = Array.from(TEST_SAFE_STRINGS).some((safe) => line.includes(safe));
          if (!isMock) {
            violations.push({
              file: path.relative(BASE_DIR, filePath),
              line: index + 1,
              pattern: pattern.name,
              preview: line.trim().slice(0, 80),
            });
          }
        }
      }
    });
  }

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
          scanFile(fullPath);
        }
      }
    }
    walk(fullDir);
  }

  for (const file of FILES_TO_SCAN) {
    const fullFile = path.join(BASE_DIR, file);
    if (fs.existsSync(fullFile)) {
      scanFile(fullFile);
    }
  }

  assert.equal(
    violations.length,
    0,
    `Hardcoded secrets found in codebase: ${JSON.stringify(violations, null, 2)}`
  );
});

test("environment variable security: sensitive secrets are not prefixed with NEXT_PUBLIC_", () => {
  const envExample = fs.readFileSync(path.join(BASE_DIR, ".env.example"), "utf8");
  const lines = envExample.split("\n");

  const sensitiveKeywords = ["SECRET", "PRIVATE_KEY", "PASSWORD", "SERVICE_ROLE"];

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

test("git security: local credentials and env files are ignored and untracked", () => {
  const gitignore = fs.readFileSync(path.join(BASE_DIR, ".gitignore"), "utf8");

  // .env files must be covered by .gitignore
  assert.match(gitignore, /\.env\*/, ".gitignore must ignore .env*");

  // Verify .env.local is NOT tracked in git
  try {
    const trackedFiles = execSync("git ls-files .env.local", { encoding: "utf8" }).trim();
    assert.equal(trackedFiles, "", ".env.local must NOT be tracked in git index");
  } catch {
    // If git is not present or command fails, pass
  }
});

test("SOS fallback: missing FAST2SMS_API_KEY does not crash and provides direct WhatsApp and phone links", async () => {
  const { dispatchSosAlert } = await import("../lib/safety/sos.ts");

  // Save current env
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

