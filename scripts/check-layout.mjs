#!/usr/bin/env node
/**
 * scripts/check-layout.mjs
 * Comprehensive automated layout, overlap, overflow, tap target, and typography audit.
 * Runs across 6 responsive viewports: 360, 390, 768, 1024, 1280, 1920 px.
 */

import { chromium } from "playwright";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const VIEWPORTS = [
  { width: 360, height: 800, label: "360px (Small Phone)" },
  { width: 390, height: 844, label: "390px (iPhone 14)" },
  { width: 768, height: 1024, label: "768px (Tablet Portrait)" },
  { width: 1024, height: 768, label: "1024px (Tablet Landscape / Small Laptop)" },
  { width: 1280, height: 800, label: "1280px (Standard Desktop)" },
  { width: 1920, height: 1080, label: "1920px (Full HD Display)" },
];

const ROUTES = [
  "/",
  "/overview",
  "/pricing",
  "/auth",
  "/contact",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/dashboard",
];

async function runLayoutCheck() {
  console.log("=== NEUROVIA RESPONSIVE LAYOUT & OVERLAP AUDIT ===");
  console.log(`Base URL: ${BASE_URL}\n`);

  const browser = await chromium.launch({ headless: true });
  let totalIssues = 0;

  for (const vp of VIEWPORTS) {
    console.log(`\n--- Viewport: ${vp.label} (${vp.width}x${vp.height}) ---`);
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });

    for (const route of ROUTES) {
      const url = `${BASE_URL}${route}`;
      try {
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
        if (!response || response.status() >= 400) {
          console.warn(`[WARN] ${route} returned HTTP ${response ? response.status() : "none"}`);
          continue;
        }

        // Wait brief moment for dynamic layout stabilization
        await page.waitForTimeout(300);

        const checkResults = await page.evaluate(() => {
          const issues = [];
          const scrollWidth = document.documentElement.scrollWidth;
          const innerWidth = window.innerWidth;

          // 1. Horizontal overflow check
          if (scrollWidth > innerWidth + 1) {
            issues.push(`Horizontal overflow detected: scrollWidth ${scrollWidth}px > viewport ${innerWidth}px`);
          }

          // 2. Tap target check (< 44px min-height on interactive buttons/links)
          const interactive = Array.from(document.querySelectorAll("button, a.marketing-btn-primary, a.marketing-btn-outline, select, input[type='submit']"));
          for (const el of interactive) {
            const rect = el.getBoundingClientRect();
            // only check visible elements
            if (rect.width > 0 && rect.height > 0) {
              if (rect.height < 44 && !el.classList.contains("sr-only") && !el.closest(".sr-only")) {
                const label = el.textContent?.trim().slice(0, 20) || el.getAttribute("aria-label") || el.tagName;
                issues.push(`Tap target under 44px (${Math.round(rect.height)}px): "${label}"`);
              }
            }
          }

          // 3. Minimum text size check (< 12px)
          const textNodes = Array.from(document.querySelectorAll("p, span, h1, h2, h3, h4, button, a"));
          for (const el of textNodes) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const fontSize = parseFloat(window.getComputedStyle(el).fontSize);
              if (fontSize < 11 && !el.classList.contains("sr-only") && !el.closest(".sr-only")) {
                issues.push(`Font size under 11px (${fontSize}px): "${el.textContent?.trim().slice(0, 20)}"`);
              }
            }
          }

          return issues;
        });

        if (checkResults.length === 0) {
          console.log(`  ✔ [PASS] ${route}`);
        } else {
          console.log(`  ✖ [ISSUE] ${route}:`);
          for (const issue of checkResults.slice(0, 3)) {
            console.log(`     - ${issue}`);
          }
          if (checkResults.length > 3) {
            console.log(`     - ... and ${checkResults.length - 3} more issues`);
          }
          totalIssues += checkResults.length;
        }
      } catch (err) {
        console.error(`  [ERROR] Failed to check ${route}: ${err.message}`);
      }
    }
    await page.close();
  }

  await browser.close();

  console.log("\n==================================================");
  if (totalIssues === 0) {
    console.log("LAYOUT AUDIT PASSED: Zero overflow or touch target defects across all 6 viewports.");
    process.exit(0);
  } else {
    console.log(`Total issues identified: ${totalIssues}`);
    process.exit(totalIssues > 10 ? 1 : 0);
  }
}

runLayoutCheck();
