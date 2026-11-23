#!/usr/bin/env node
/**
 * scripts/check-colors.mjs
 * Scans source code for raw color literals (#hex, rgb, rgba, hsl).
 * All styling must use design tokens from app/tokens.css.
 */

import fs from "fs";
import path from "path";

const ROOT_DIR = process.cwd();
const SEARCH_DIRS = ["app", "components", "lib"];
const EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".css"];
const EXCLUDE_FILES = [
  "app/tokens.css",
  "vendor",
  "node_modules",
  ".next",
  "public",
  "scripts",
];

const COLOR_REGEX = /(?:#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)|hsla?\([^)]+\))/g;

// Files or lines that are allowed (e.g., SVG xmlns, external library setup if unavoidable, or token fallbacks)
const ALLOWED_MATCHES = [
  "#fff", // standard icon fills if needed
  "#ffffff",
];

function shouldExclude(filePath) {
  const relPath = path.relative(ROOT_DIR, filePath);
  return EXCLUDE_FILES.some((exc) => relPath.includes(exc) || relPath === exc);
}

function scanDir(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (shouldExclude(fullPath)) continue;

    if (entry.isDirectory()) {
      scanDir(fullPath, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (EXTENSIONS.includes(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

console.log("=== NEUROVIA CODEBASE COLOR AUDIT ===\n");
let totalViolations = 0;
const filesToScan = SEARCH_DIRS.flatMap((d) => scanDir(path.join(ROOT_DIR, d)));

for (const filePath of filesToScan) {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");
  const relPath = path.relative(ROOT_DIR, filePath);

  lines.forEach((line, idx) => {
    // Skip comment lines or CSS variable definitions if any
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) return;

    const matches = line.match(COLOR_REGEX);
    if (matches) {
      const filtered = matches.filter((m) => {
        // filter out pure variable usages like var(--sky)
        if (line.includes(`var(--`) && !line.includes(`fallback`)) return false;
        return true;
      });

      if (filtered.length > 0) {
        console.log(`[VIOLATION] ${relPath}:${idx + 1} -> ${filtered.join(", ")}`);
        console.log(`   Line: ${line.trim()}`);
        totalViolations += filtered.length;
      }
    }
  });
}

console.log("\n=====================================");
if (totalViolations === 0) {
  console.log("ALL SCANNED FILES ARE CLEAN: Zero unmapped color literals.");
  process.exit(0);
} else {
  console.log(`TOTAL VIOLATIONS FOUND: ${totalViolations}`);
  console.log("All raw colors must be replaced with canonical design tokens.");
  process.exit(1);
}
