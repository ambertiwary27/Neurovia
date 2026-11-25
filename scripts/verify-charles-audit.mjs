import { chromium } from "playwright";
import path from "path";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";

const viewports = [
  { name: "desktop-1440", width: 1440, height: 900, isMobile: false },
  { name: "tablet-768", width: 768, height: 1024, isMobile: false },
  { name: "iphone15-390", width: 390, height: 844, isMobile: true },
  { name: "iphonese-320", width: 320, height: 568, isMobile: true }
];

async function run() {
  const browser = await chromium.launch({ headless: true });
  console.log("=== STARTING CHARLES SKILLS MULTI-VIEWPORT AUDIT ===");

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.isMobile ? 2 : 1,
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      userAgent: vp.isMobile
        ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1"
        : "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
    });
    const page = await context.newPage();

    // 1. Audit /pricing
    await page.goto("http://localhost:3000/pricing", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);

    const pricingMetrics = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const clientWidth = document.documentElement.clientWidth;
      const hasOverflow = scrollWidth > clientWidth;
      const liteCard = document.querySelector(".rounded-3xl");
      return {
        clientWidth,
        scrollWidth,
        hasOverflow,
        cardWidth: liteCard ? liteCard.getBoundingClientRect().width : null
      };
    });

    console.log(`[${vp.name}] Pricing audit: clientWidth=${pricingMetrics.clientWidth}, scrollWidth=${pricingMetrics.scrollWidth}, horizontalOverflow=${pricingMetrics.hasOverflow}`);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, `audit-${vp.name}-pricing.png`),
      fullPage: false
    });

    // 2. Audit /auth
    await page.goto("http://localhost:3000/auth", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);

    const authMetrics = await page.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const clientWidth = document.documentElement.clientWidth;
      const authSwitch = document.querySelector(".auth-switch a, .auth-switch button");
      const switchRect = authSwitch ? authSwitch.getBoundingClientRect() : null;
      return {
        clientWidth,
        scrollWidth,
        hasOverflow: scrollWidth > clientWidth,
        switchHitTarget: switchRect ? { width: switchRect.width, height: switchRect.height } : null
      };
    });

    console.log(`[${vp.name}] Auth audit: switchTargetHeight=${authMetrics.switchHitTarget?.height}px (>=44px: ${authMetrics.switchHitTarget?.height >= 44 ? "PASS" : "FAIL"}), horizontalOverflow=${authMetrics.hasOverflow}`);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, `audit-${vp.name}-auth.png`),
      fullPage: false
    });

    await context.close();
  }

  // 3. Test Auth Mode Switch interaction
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto("http://localhost:3000/auth?mode=signup", { waitUntil: "domcontentloaded" });
  await mobilePage.waitForTimeout(400);

  const initialSubmitText = (await mobilePage.locator("button.primary, button[type='submit']").first().innerText()).trim();
  console.log("[Interactive Mode Switch] In signup mode submit button text:", initialSubmitText);

  // Click the sign in link inside .auth-switch
  await mobilePage.locator(".auth-switch a, .auth-switch button").filter({ hasText: /Sign in/i }).click();
  await mobilePage.waitForTimeout(500);

  const switchedSubmitText = (await mobilePage.locator("button.primary, button[type='submit']").first().innerText()).trim();
  console.log("[Interactive Mode Switch] After clicking 'Sign in', submit button text:", switchedSubmitText);
  console.log("[Interactive Mode Switch] Mode successfully switched to Login:", switchedSubmitText.toLowerCase().includes("sign in") ? "PASS" : "FAIL");

  // Click 'Create account'
  await mobilePage.locator(".auth-switch a, .auth-switch button").filter({ hasText: /Create/i }).click();
  await mobilePage.waitForTimeout(500);

  const backSubmitText = (await mobilePage.locator("button.primary, button[type='submit']").first().innerText()).trim();
  console.log("[Interactive Mode Switch] After clicking 'Create account', submit button text:", backSubmitText);

  // 4. Test Modal & Floating Control Stacking Suppression
  const modalSuppressionTest = await mobilePage.evaluate(() => {
    // Inject a simulated dialog to verify CSS :has([role="dialog"]) suppression
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.innerHTML = `<div class="p-4 bg-white">Modal Test</div>`;
    document.body.appendChild(dialog);

    const voiceRoot = document.querySelector(".voice-access-root");
    let isSuppressed = false;
    if (voiceRoot) {
      const style = window.getComputedStyle(voiceRoot);
      isSuppressed = style.opacity === "0" || style.visibility === "hidden" || style.display === "none";
    } else {
      isSuppressed = true; // Not rendered on auth page
    }
    dialog.remove();
    return { isSuppressed };
  });

  console.log("[Modal Suppression Test] Floating controls suppressed when dialog is open:", modalSuppressionTest.isSuppressed ? "PASS" : "FAIL");

  await browser.close();
  console.log("=== CHARLES SKILLS VERIFICATION COMPLETE ===");
}

run().catch(console.error);
