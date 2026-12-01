import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const REQUIRED_LANGS = ["en", "hi", "as", "bn", "kha", "mni", "nag", "ta", "mr"];

const vite = await createServer({
  appType: "custom",
  configFile: false,
  root,
  resolve: { alias: { "@": root } },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
});

after(async () => {
  await vite.close();
});

const WORD_BANK_KEY_RE = /\.(validList|concepts|synonyms|voiceHints)\[\d+\]$/;

function collectLeaves(node, prefix = "", map = new Map(), skipWordBanks = false) {
  if (typeof node === "string") {
    map.set(prefix, node);
    return map;
  }
  if (Array.isArray(node)) {
    if (skipWordBanks && node.length > 0 && typeof node[0] === "string" && /\.(validList|concepts|synonyms|voiceHints)$/.test(prefix)) {
      return map;
    }
    node.forEach((item, idx) => collectLeaves(item, `${prefix}[${idx}]`, map, skipWordBanks));
    return map;
  }
  if (node && typeof node === "object") {
    for (const k of Object.keys(node)) {
      collectLeaves(node[k], prefix ? `${prefix}.${k}` : k, map, skipWordBanks);
    }
  }
  return map;
}

function extractPlaceholders(str) {
  return [...new Set(str.match(/\{\{[a-zA-Z0-9_]+\}\}|\{[a-zA-Z0-9_]+\}/g) || [])].sort();
}

test("all 9 languages have complete dictionary and marketing key parity with zero empty strings", async () => {
  const { SUPPORTED_LANGUAGES, dictionaries } = await vite.ssrLoadModule("/lib/i18n/index.ts");
  const { marketingTranslations } = await vite.ssrLoadModule("/content/marketing.ts");

  assert.deepEqual([...SUPPORTED_LANGUAGES].sort(), [...REQUIRED_LANGS].sort());

  const enDictLeaves = collectLeaves(dictionaries.en, "", new Map(), true);
  const enMktLeaves = collectLeaves(marketingTranslations.en, "", new Map(), true);

  for (const lang of REQUIRED_LANGS) {
    const langDictLeaves = collectLeaves(dictionaries[lang], "", new Map(), true);
    const langMktLeaves = collectLeaves(marketingTranslations[lang], "", new Map(), true);

    assert.equal(
      langDictLeaves.size,
      enDictLeaves.size,
      `Dictionary leaf count mismatch for ${lang}: got ${langDictLeaves.size}, expected ${enDictLeaves.size}`
    );
    assert.equal(
      langMktLeaves.size,
      enMktLeaves.size,
      `Marketing leaf count mismatch for ${lang}: got ${langMktLeaves.size}, expected ${enMktLeaves.size}`
    );

    for (const [key, enVal] of enDictLeaves.entries()) {
      if (WORD_BANK_KEY_RE.test(key)) continue;
      const val = langDictLeaves.get(key);
      assert.ok(typeof val === "string" && val.trim().length > 0, `[${lang}] dict missing/empty key ${key}`);
      assert.deepEqual(
        extractPlaceholders(val),
        extractPlaceholders(enVal),
        `[${lang}] placeholder mismatch at ${key}`
      );
    }

    for (const [key, enVal] of enMktLeaves.entries()) {
      const val = langMktLeaves.get(key);
      assert.ok(typeof val === "string" && val.trim().length > 0, `[${lang}] marketing missing/empty key ${key}`);
      assert.deepEqual(
        extractPlaceholders(val),
        extractPlaceholders(enVal),
        `[${lang}] marketing placeholder mismatch at ${key}`
      );
    }
  }
});

test("dictionaries use native scripts and do not copy Hindi/Bengali or spread ...en", async () => {
  const { dictionaries } = await vite.ssrLoadModule("/lib/i18n/index.ts");

  for (const lang of REQUIRED_LANGS) {
    if (lang === "en") continue;
    const raw = fs.readFileSync(path.join(root, `lib/i18n/dictionaries/${lang}.ts`), "utf8");
    assert.doesNotMatch(raw, /\.\.\.\s*en\b/, `${lang}.ts must not spread ...en`);
  }

  const mktRaw = fs.readFileSync(path.join(root, "content/marketing.ts"), "utf8");
  assert.doesNotMatch(mktRaw, /\.\.\.\s*en\b/, "content/marketing.ts must not spread ...en");

  // Sample script assertions on visible greetings/navigation
  assert.match(dictionaries.hi.nav.overview, /[\u0900-\u097F]/);
  assert.match(dictionaries.mr.nav.overview, /[\u0900-\u097F]/);
  assert.notEqual(dictionaries.hi.common.tagline, dictionaries.mr.common.tagline);

  assert.match(dictionaries.bn.nav.overview, /[\u0980-\u09FF]/);
  assert.match(dictionaries.as.nav.overview, /[\u0980-\u09FF]/);
  assert.match(dictionaries.mni.nav.overview, /[\u0980-\u09FF]/);
  assert.notEqual(dictionaries.bn.common.tagline, dictionaries.as.common.tagline);
  assert.notEqual(dictionaries.bn.common.tagline, dictionaries.mni.common.tagline);

  assert.match(dictionaries.ta.nav.overview, /[\u0B80-\u0BFF]/);
});

test("i18n runtime helpers support interpolation, pluralization, API errors, and locale formatting", async () => {
  const {
    interpolate,
    pluralize,
    translateApiError,
    formatCurrencyINR,
    normalizeLanguage,
    isValidLanguage,
  } = await vite.ssrLoadModule("/lib/i18n/index.ts");

  assert.equal(isValidLanguage("ta"), true);
  assert.equal(isValidLanguage("mr"), true);
  assert.equal(normalizeLanguage("ta-IN"), "ta");
  assert.equal(normalizeLanguage("mr-IN"), "mr");
  assert.equal(normalizeLanguage("unknown"), "en");

  assert.equal(interpolate("Hello {{name}}", { name: "Asha" }), "Hello Asha");
  assert.equal(pluralize(0, { zero: "no items", one: "1 item", other: "{{count}} items" }), "no items");
  assert.equal(pluralize(1, { one: "1 item", other: "many items" }), "1 item");
  assert.equal(pluralize(3, { one: "1 item", other: "many items" }), "many items");

  const hiErr = translateApiError("hi", "Unauthorized");
  const taErr = translateApiError("ta", "Unauthorized");
  const mrErr = translateApiError("mr", "Unauthorized");
  assert.notEqual(hiErr, "Unauthorized");
  assert.notEqual(taErr, "Unauthorized");
  assert.notEqual(mrErr, "Unauthorized");

  assert.match(formatCurrencyINR("ta", 1), /₹/);
  assert.match(formatCurrencyINR("mr", 2), /₹/);
});

test("backend language validation, inline app tables, fonts, and CSS cover all 9 languages", () => {
  const stateRoute = fs.readFileSync(path.join(root, "app/api/state/route.ts"), "utf8");
  assert.match(stateRoute, /isValidLanguage|normalizeLanguage/);

  const fontsTs = fs.readFileSync(path.join(root, "lib/fonts.ts"), "utf8");
  assert.match(fontsTs, /Noto_Sans_Tamil/);
  assert.match(fontsTs, /Noto_Sans_Meetei_Mayek/);

  const css = fs.readFileSync(path.join(root, "app/globals.css"), "utf8");
  for (const lang of ["hi", "mr", "as", "bn", "mni", "ta"]) {
    assert.ok(css.includes(`:lang(${lang})`), `app/globals.css should configure typography for :lang(${lang})`);
  }

  const neuroviaApp = fs.readFileSync(path.join(root, "app/neurovia-app.tsx"), "utf8");
  for (const table of [
    "copy",
    "interfaceCopy",
    "languageEssentials",
    "careSafetyCopy",
    "careStatusCopy",
    "toolkitCopy",
    "clinicalRiskCopy",
    "localizedScrambleRoots",
    "photoMemoriesUi",
  ]) {
    const start = neuroviaApp.indexOf(`const ${table}:`);
    assert.notEqual(start, -1, `Expected ${table} table in app/neurovia-app.tsx`);
    const slice = neuroviaApp.slice(start, start + 140000);
    for (const lang of ["ta", "mr", "kha", "mni", "nag"]) {
      assert.match(slice, new RegExp(`\\b${lang}:\\s*\\{`), `${table} in app/neurovia-app.tsx must define ${lang}`);
    }
  }
  assert.doesNotMatch(
    neuroviaApp,
    /Object\.assign\(interfaceCopy\[language\]\s*,/,
    "app/neurovia-app.tsx must initialize interfaceCopy[language] before Object.assign"
  );
});

test("A.1: every language table covers all 9 languages and unknown/empty values fall back to English", async () => {
  const {
    SUPPORTED_LANGUAGES,
    LANGUAGES_META,
    getDictionary,
    authTranslations,
    normalizeLanguage,
    translateApiError,
  } = await vite.ssrLoadModule("/lib/i18n/index.ts");
  const { voiceLanguages } = await vite.ssrLoadModule("/voice/i18n.ts");

  for (const lang of SUPPORTED_LANGUAGES) {
    assert.ok(LANGUAGES_META[lang]?.nativeName, `LANGUAGES_META missing ${lang}`);
    assert.ok(authTranslations[lang]?.signIn, `authTranslations missing ${lang}`);
    assert.ok(getDictionary(lang)?.nav?.overview, `getDictionary missing ${lang}`);
    assert.ok(voiceLanguages.some((v) => v.id === lang), `voiceLanguages missing ${lang}`);
  }

  for (const bad of [undefined, "", "xx"]) {
    assert.equal(normalizeLanguage(bad), "en");
    assert.equal(getDictionary(bad).nav.overview, getDictionary("en").nav.overview);
    assert.equal(translateApiError(bad, "Unauthorized"), translateApiError("en", "Unauthorized"));
  }
});
