import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3000";
const OUTPUT_DIR = path.join(process.cwd(), "docs", "review-screenshots");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: "390px", width: 390, height: 844 },
  { name: "768px", width: 768, height: 1024 },
  { name: "1280px", width: 1280, height: 800 },
  { name: "1920px", width: 1920, height: 1080 },
];

const ROUTES = [
  { path: "/", name: "home", fullPage: true },
  { path: "/overview", name: "overview", fullPage: true },
  { path: "/pricing", name: "pricing", fullPage: true },
  { path: "/contact", name: "contact", fullPage: false },
  { path: "/privacy", name: "privacy", fullPage: false },
  { path: "/terms", name: "terms", fullPage: false },
  { path: "/refund-policy", name: "refund-policy", fullPage: false },
  { path: "/auth", name: "auth-signin", fullPage: false },
  { path: "/auth?mode=signup", name: "auth-signup", fullPage: false },
  { path: "/auth?portal=doctor", name: "auth-doctor", fullPage: false },
  { path: "/auth?mode=forgot", name: "auth-reset", fullPage: false },
  { path: "/dashboard", name: "dashboard-today", fullPage: false },
];

const LOCALIZED = [
  { lang: "hi", name: "hindi" },
  { lang: "bn", name: "bengali" },
  { lang: "as", name: "assamese" },
];

async function capture() {
  console.log("=== CAPTURING 2X RETINA REVIEW SCREENSHOTS ===");
  const browser = await chromium.launch();

  for (const vp of VIEWPORTS) {
    console.log(`\nCapturing viewport: ${vp.name} (${vp.width}x${vp.height} @2x)...`);
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    for (const route of ROUTES) {
      try {
        const url = `${BASE_URL}${route.path}`;
        await page.goto(url, { waitUntil: "networkidle", timeout: 15000 });
        await page.waitForTimeout(400); // Allow render animations to settle

        const filename = `${route.name}-${vp.name}.png`;
        const filepath = path.join(OUTPUT_DIR, filename);
        await page.screenshot({ path: filepath, fullPage: route.fullPage });
        console.log(`  ✔ Captured: ${filename}`);
      } catch (err) {
        console.warn(`  ✖ Failed ${route.name}-${vp.name}:`, err.message);
      }
    }

    await context.close();
  }

  // Localized Captures (390px & 1280px)
  for (const loc of LOCALIZED) {
    console.log(`\nCapturing localized screenshots: ${loc.name} (${loc.lang})...`);
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      extraHTTPHeaders: {
        Cookie: `neurovia-lang=${loc.lang}`,
      },
    });
    const page = await context.newPage();

    const targets = [
      { path: "/", name: `home-${loc.name}-1280px`, fullPage: false },
      { path: "/auth", name: `auth-${loc.name}-1280px`, fullPage: false },
      { path: "/dashboard", name: `dashboard-${loc.name}-1280px`, fullPage: false },
    ];

    for (const target of targets) {
      try {
        await page.goto(`${BASE_URL}${target.path}`, { waitUntil: "networkidle", timeout: 15000 });
        await page.waitForTimeout(400);
        const filepath = path.join(OUTPUT_DIR, `${target.name}.png`);
        await page.screenshot({ path: filepath, fullPage: target.fullPage });
        console.log(`  ✔ Captured: ${target.name}.png`);
      } catch (err) {
        console.warn(`  ✖ Failed ${target.name}:`, err.message);
      }
    }
    await context.close();
  }

  await browser.close();
  console.log("\nAll 2x review screenshots captured in docs/review-screenshots/!");
}

capture().catch((err) => {
  console.error("Screenshot capture script error:", err);
  process.exit(1);
});
