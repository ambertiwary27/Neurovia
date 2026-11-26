import fs from "node:fs";
import path from "node:path";

const FORBIDDEN_PUBLIC_KEYWORDS = ["SECRET", "SERVICE", "PRIVATE", "PASSWORD", "TOKEN"];
const BASE_DIR = process.cwd();

function collectNamesFromEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const names = [];
  const lines = fs.readFileSync(filePath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    names.push(trimmed.slice(0, eqIndex).trim());
  }
  return names;
}

const candidateNames = new Set([
  ...Object.keys(process.env),
  ...collectNamesFromEnvFile(path.join(BASE_DIR, ".env.example")),
  ...collectNamesFromEnvFile(path.join(BASE_DIR, ".env.local")),
]);

const violations = [];
const checkedPublicNames = [];

for (const name of [...candidateNames].sort()) {
  if (!name.startsWith("NEXT_PUBLIC_")) continue;
  checkedPublicNames.push(name);
  const upper = name.toUpperCase();
  const matched = FORBIDDEN_PUBLIC_KEYWORDS.filter((kw) => upper.includes(kw));
  if (matched.length > 0) {
    violations.push({ name, matchedKeywords: matched });
  }
}

console.log(`Checked ${checkedPublicNames.length} NEXT_PUBLIC_* variable name(s): ${checkedPublicNames.join(", ")}`);

if (violations.length > 0) {
  console.error("Forbidden NEXT_PUBLIC_* variable names detected:", JSON.stringify(violations, null, 2));
  process.exit(1);
}

console.log("Public environment variable check passed: 0 forbidden NEXT_PUBLIC_* names.");
