#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { findSecretViolations } from "./check-secrets.mjs";

const stagedRaw = execSync("git diff --cached --name-only --diff-filter=ACMR", {
  encoding: "utf8",
}).trim();

if (!stagedRaw) {
  process.exit(0);
}

const stagedFiles = stagedRaw
  .split("\n")
  .map((file) => file.trim())
  .filter(Boolean);

const blockedEnvFiles = [];
const secretViolations = [];

for (const relPath of stagedFiles) {
  const baseName = path.basename(relPath);
  if (baseName.startsWith(".env") && baseName !== ".env.example") {
    blockedEnvFiles.push(relPath);
    continue;
  }

  const absPath = path.resolve(relPath);
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) continue;

  try {
    const stagedContent = execSync(`git show ":${relPath}"`, {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
    });
    secretViolations.push(...findSecretViolations(absPath, stagedContent, process.cwd()));
  } catch {
    // Skip binary blobs that fail utf8 decode or deleted entries
  }
}

if (blockedEnvFiles.length > 0 || secretViolations.length > 0) {
  console.error("\n[pre-commit-secrets] Commit blocked to prevent secret leakage.");
  if (blockedEnvFiles.length > 0) {
    console.error("Disallowed staged env files:", blockedEnvFiles.join(", "));
  }
  if (secretViolations.length > 0) {
    for (const v of secretViolations) {
      console.error(`- ${v.file}:${v.line} matched ${v.pattern}`);
    }
  }
  console.error("Remove secrets and move credentials to .env.local / Vercel env vars.\n");
  process.exit(1);
}
