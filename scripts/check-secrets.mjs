import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

export const FORBIDDEN_SECRET_PATTERNS = [
  {
    name: "Private Key Header",
    regex: /-----BEGIN\s+(?:[A-Z]+\s+)?PRIVATE\s+KEY-----/,
  },
  {
    name: "AWS Secret Access Key",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: "GitHub Personal Access Token",
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[a-zA-Z0-9]{36,}\b/,
  },
  {
    name: "Razorpay Key Literal",
    regex: /\brzp_(?:live|test)_[a-zA-Z0-9]{14,}\b/,
  },
  {
    name: "JWT Token Literal",
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
  },
  {
    name: "Supabase Secret Key",
    regex: /\bsb_secret_[A-Za-z0-9_-]{16,}\b/,
  },
  {
    name: "OpenAI Secret Key",
    regex: /\bsk-[a-zA-Z0-9]{20,}\b/,
  },
  {
    name: "HuggingFace Token",
    regex: /\bhf_[a-zA-Z0-9]{20,}\b/,
  },
  {
    name: "Postgres Connection URI with Password",
    regex: /postgres(?:ql)?:\/\/[^:\s/]+:([^@\s]+)@/,
  },
  {
    name: "Env Fallback Secret Literal",
    regex: /process\.env\.[A-Z0-9_]+\s*(?:\|\||\?\?)\s*["'](?!https?:\/\/|\/)[A-Za-z0-9_+/=-]{16,}["']/,
  },
];

export const IGNORE_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg",
  ".woff", ".woff2", ".ttf", ".eot", ".mp3", ".wav", ".ogg", ".crt",
  ".pdf", ".apk", ".aab", ".jar", ".zip", ".wasm", ".onnx",
]);

const SAFE_ALLOWLIST_SUBSTRINGS = [
  "rzp_test_simulated_key",
  "rzp_test_placeholder",
  "your-razorpay-key",
  "your-secret",
  "SamplePass123!",
  "ValidPassword123!",
  "SecurePassword123!",
  "StrongPassword890!",
  "wrongpassword",
  "Password123!",
];

const SKIP_PATHS = new Set([
  "scripts/check-secrets.mjs",
  "tests/secrets-audit.test.mjs",
  "package-lock.json",
  ".env.example",
]);

/**
 * Scan a text string line by line for forbidden secret patterns.
 * Returns violation metadata with values redacted/truncated.
 */
export function findSecretViolations(filePath, content, baseDir = process.cwd()) {
  const relPath = path.relative(baseDir, filePath).replaceAll(path.sep, "/");
  if (SKIP_PATHS.has(relPath) || relPath.startsWith(".next/") || relPath.startsWith("node_modules/")) {
    return [];
  }

  const ext = path.extname(filePath).toLowerCase();
  if (IGNORE_EXTENSIONS.has(ext)) return [];

  const violations = [];
  const lines = content.split("\n");
  lines.forEach((line, index) => {
    for (const pattern of FORBIDDEN_SECRET_PATTERNS) {
      if (pattern.regex.test(line)) {
        const isSafeMock = SAFE_ALLOWLIST_SUBSTRINGS.some((safe) => line.includes(safe));
        if (!isSafeMock) {
          violations.push({
            file: relPath,
            line: index + 1,
            pattern: pattern.name,
          });
        }
      }
    }
  });
  return violations;
}

/**
 * List any tracked .env* files other than .env.example.
 */
export function getTrackedEnvFiles(cwd = process.cwd()) {
  const output = execSync('git ls-files ".env*"', { cwd, encoding: "utf8" }).trim();
  if (!output) return [];
  return output
    .split("\n")
    .map((entry) => entry.trim())
    .filter((entry) => entry && path.basename(entry) !== ".env.example");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const baseDir = process.cwd();
  const scanDirs = ["app", "lib", "components", "public", "scripts", "tests", "voice", "hooks"];
  const scanFiles = ["proxy.ts", "next.config.ts", "package.json", ".gitignore"];
  const allViolations = [];

  function walk(dirPath) {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        try {
          const content = fs.readFileSync(fullPath, "utf8");
          allViolations.push(...findSecretViolations(fullPath, content, baseDir));
        } catch {
          // Ignore unreadable binary/permission entries
        }
      }
    }
  }

  for (const dir of scanDirs) walk(path.join(baseDir, dir));
  for (const file of scanFiles) {
    const full = path.join(baseDir, file);
    if (fs.existsSync(full)) {
      allViolations.push(...findSecretViolations(full, fs.readFileSync(full, "utf8"), baseDir));
    }
  }

  const trackedEnv = getTrackedEnvFiles(baseDir);
  if (trackedEnv.length > 0 || allViolations.length > 0) {
    if (trackedEnv.length > 0) {
      console.error("Tracked .env files found:", trackedEnv.join(", "));
    }
    if (allViolations.length > 0) {
      console.error("Secret pattern violations:", JSON.stringify(allViolations, null, 2));
    }
    process.exit(1);
  }
  console.log("Secret pattern check passed: 0 violations, 0 disallowed tracked .env* files.");
}
