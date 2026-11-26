#!/usr/bin/env node
/**
 * scripts/check-i18n.mjs
 * Audits full 9-language translation parity, placeholder consistency,
 * zero English spreads, script coverage, and native review registry.
 */

import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const ROOT_DIR = process.cwd();
const REQUIRED_LANGS = ["en", "hi", "as", "bn", "kha", "mni", "nag", "ta", "mr"];
const REVIEW_FILE = path.join(ROOT_DIR, "i18n/review-needed.json");

function extractPlaceholders(str) {
  const matches = str.match(/\{\{[a-zA-Z0-9_]+\}\}|\{[a-zA-Z0-9_]+\}/g) || [];
  return [...new Set(matches)].sort();
}

const WORD_BANK_SUFFIXES = [".validList", ".concepts", ".synonyms", ".voiceHints"];

function walkCompare(base, target, lang, prefix, errors) {
  if (typeof base === "string") {
    if (typeof target !== "string") {
      errors.push(`[${lang}] ${prefix}: expected string, got ${typeof target}`);
      return 0;
    }
    if (target.trim().length === 0) {
      errors.push(`[${lang}] ${prefix}: empty translation string`);
    }
    if (/\b(TODO|TBD|FIXME|\[missing\])\b/i.test(target)) {
      errors.push(`[${lang}] ${prefix}: placeholder stub detected (${target})`);
    }
    const baseVars = extractPlaceholders(base);
    const targetVars = extractPlaceholders(target);
    if (baseVars.join(",") !== targetVars.join(",")) {
      errors.push(
        `[${lang}] ${prefix}: placeholder mismatch — expected [${baseVars.join(", ")}], got [${targetVars.join(", ")}]`
      );
    }
    return 1;
  }

  if (Array.isArray(base)) {
    if (!Array.isArray(target)) {
      errors.push(`[${lang}] ${prefix}: expected array, got ${typeof target}`);
      return 0;
    }
    const isWordBank = WORD_BANK_SUFFIXES.some((s) => prefix.endsWith(s));
    if (isWordBank) {
      if (target.length === 0) {
        errors.push(`[${lang}] ${prefix}: word bank array must not be empty`);
      }
      let count = 0;
      for (let i = 0; i < target.length; i++) {
        if (typeof target[i] !== "string" || target[i].trim().length === 0) {
          errors.push(`[${lang}] ${prefix}[${i}]: empty word bank item`);
        } else {
          count++;
        }
      }
      return count;
    }
    if (base.length !== target.length) {
      errors.push(`[${lang}] ${prefix}: array length mismatch — expected ${base.length}, got ${target.length}`);
    }
    let count = 0;
    const len = Math.min(base.length, target.length);
    for (let i = 0; i < len; i++) {
      count += walkCompare(base[i], target[i], lang, `${prefix}[${i}]`, errors);
    }
    return count;
  }

  if (base && typeof base === "object") {
    if (!target || typeof target !== "object") {
      errors.push(`[${lang}] ${prefix}: expected object, got ${typeof target}`);
      return 0;
    }
    let count = 0;
    for (const key of Object.keys(base)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      if (!(key in target)) {
        errors.push(`[${lang}] ${nextPrefix}: missing key`);
        continue;
      }
      count += walkCompare(base[key], target[key], lang, nextPrefix, errors);
    }
    for (const key of Object.keys(target)) {
      if (!(key in base)) {
        const nextPrefix = prefix ? `${prefix}.${key}` : key;
        errors.push(`[${lang}] ${nextPrefix}: extra key not present in en`);
      }
    }
    return count;
  }

  return 0;
}

function collectLeafMap(node, prefix = "", out = new Map()) {
  if (typeof node === "string") {
    out.set(prefix, node);
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((item, i) => collectLeafMap(item, `${prefix}[${i}]`, out));
    return out;
  }
  if (node && typeof node === "object") {
    for (const key of Object.keys(node)) {
      collectLeafMap(node[key], prefix ? `${prefix}.${key}` : key, out);
    }
  }
  return out;
}

async function main() {
  console.log("=== NEUROVIA 9-LANGUAGE i18n COMPLETENESS AUDIT ===\n");
  const errors = [];

  // 1. Static check: zero fallback spreads in dictionaries and marketing.ts
  for (const lang of REQUIRED_LANGS) {
    if (lang === "en") continue;
    const dictPath = path.join(ROOT_DIR, `lib/i18n/dictionaries/${lang}.ts`);
    if (!fs.existsSync(dictPath)) {
      errors.push(`Missing dictionary file: ${dictPath}`);
      continue;
    }
    const raw = fs.readFileSync(dictPath, "utf8");
    if (/\.\.\.\s*en\b/.test(raw)) {
      errors.push(`${dictPath}: contains "...en" fallback spread`);
    }
  }
  const mktPath = path.join(ROOT_DIR, "content/marketing.ts");
  if (/\.\.\.\s*en\b/.test(fs.readFileSync(mktPath, "utf8"))) {
    errors.push("content/marketing.ts: contains \"...en\" fallback spread");
  }

  // 2. Check review-needed.json
  if (!fs.existsSync(REVIEW_FILE)) {
    errors.push("Missing i18n/review-needed.json");
  } else {
    const review = JSON.parse(fs.readFileSync(REVIEW_FILE, "utf8"));
    if (!review.reviewItems || Object.keys(review.reviewItems).length === 0) {
      errors.push("i18n/review-needed.json: reviewItems should list specialized low-resource terminology");
    }
  }

  // 3. Load TS modules through Vite SSR
  const vite = await createServer({
    appType: "custom",
    configFile: false,
    root: ROOT_DIR,
    resolve: { alias: { "@": ROOT_DIR } },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false },
  });

  try {
    const i18nMod = await vite.ssrLoadModule("/lib/i18n/index.ts");
    const mktMod = await vite.ssrLoadModule("/content/marketing.ts");

    const { SUPPORTED_LANGUAGES, dictionaries } = i18nMod;
    const { marketingTranslations } = mktMod;

    for (const lang of REQUIRED_LANGS) {
      if (!SUPPORTED_LANGUAGES.includes(lang)) {
        errors.push(`SUPPORTED_LANGUAGES missing "${lang}"`);
      }
    }

    const baseDict = dictionaries.en;
    const baseMkt = marketingTranslations.en;
    const enLeaves = collectLeafMap(baseDict);

    for (const lang of REQUIRED_LANGS) {
      const dict = dictionaries[lang];
      const mkt = marketingTranslations[lang];
      const leafCount = walkCompare(baseDict, dict, `dict:${lang}`, "", errors);
      const mktCount = walkCompare(baseMkt, mkt, `marketing:${lang}`, "", errors);
      console.log(`- [${lang}] verified ${leafCount} dictionary strings + ${mktCount} marketing strings`);
    }

    // 4. Verify Hindi vs Marathi and Bengali vs Assamese vs Manipuri aren't bulk-copied
    const hiLeaves = collectLeafMap(dictionaries.hi);
    const mrLeaves = collectLeafMap(dictionaries.mr);
    const bnLeaves = collectLeafMap(dictionaries.bn);
    const asLeaves = collectLeafMap(dictionaries.as);
    const mniLeaves = collectLeafMap(dictionaries.mni);

    const similarity = (a, b) => {
      let same = 0;
      let checked = 0;
      for (const [k, v] of a.entries()) {
        if (v.length < 15 || k === "common.appName" || k.startsWith("meta.")) continue;
        checked++;
        if (b.get(k) === v) same++;
      }
      return checked ? same / checked : 0;
    };

    const hiMrSim = similarity(hiLeaves, mrLeaves);
    const bnAsSim = similarity(bnLeaves, asLeaves);
    const bnMniSim = similarity(bnLeaves, mniLeaves);
    console.log(
      `\nDistinctness check (>=15 chars): hi<->mr overlap ${(hiMrSim * 100).toFixed(1)}%, bn<->as overlap ${(bnAsSim * 100).toFixed(1)}%, bn<->mni overlap ${(bnMniSim * 100).toFixed(1)}%`
    );
    if (hiMrSim > 0.25) errors.push(`Hindi and Marathi overlap too high (${(hiMrSim * 100).toFixed(1)}%)`);
    if (bnAsSim > 0.25) errors.push(`Bengali and Assamese overlap too high (${(bnAsSim * 100).toFixed(1)}%)`);
    if (bnMniSim > 0.25) errors.push(`Bengali and Manipuri overlap too high (${(bnMniSim * 100).toFixed(1)}%)`);

    // Assert English wasn't left untranslated inside non-English dictionaries
    for (const lang of ["hi", "as", "bn", "ta", "mr", "mni", "kha", "nag"]) {
      const langLeaves = collectLeafMap(dictionaries[lang]);
      let exactEnLong = 0;
      for (const [k, enVal] of enLeaves.entries()) {
        if (enVal.length < 25 || k.startsWith("errors.referenceCode")) continue;
        if (langLeaves.get(k) === enVal) exactEnLong++;
      }
      if (exactEnLong > 12) {
        errors.push(`[${lang}] has ${exactEnLong} long strings (>=25 chars) identical to English`);
      }
    }
  } finally {
    await vite.close();
  }

  if (errors.length > 0) {
    console.error(`\n❌ i18n AUDIT FAILED (${errors.length} issues):`);
    for (const err of errors.slice(0, 60)) {
      console.error(`  - ${err}`);
    }
    if (errors.length > 60) {
      console.error(`  ... and ${errors.length - 60} more issues`);
    }
    process.exit(1);
  }

  console.log("\n✅ ALL 9 LANGUAGES PASSED i18n COMPLETENESS AUDIT.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
