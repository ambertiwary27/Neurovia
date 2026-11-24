import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // iPhone 15
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1"
  });
  const page = await context.newPage();

  console.log("=== 1. Testing Marketing Header on iPhone 15 (390x844) ===");
  await page.goto("http://localhost:3000/pricing", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Check horizontal overflow
  const bodyScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const bodyClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  console.log(`ScrollWidth: ${bodyScrollWidth}, ClientWidth: ${bodyClientWidth} (Overflow: ${bodyScrollWidth > bodyClientWidth})`);

  // Check header elements
  const hamburger = page.locator("button[aria-label*='menu' i], button[aria-label*='navigation' i]").first();
  const isHamburgerVisible = await hamburger.isVisible();
  const hamburgerBox = await hamburger.boundingBox();
  console.log(`Hamburger visible: ${isHamburgerVisible}, bounds:`, hamburgerBox);

  // Check language switcher
  const langSelect = page.locator("#language-select").first();
  const isLangVisible = await langSelect.isVisible();
  const langBox = await langSelect.boundingBox();
  console.log(`Language selector visible: ${isLangVisible}, bounds:`, langBox);

  // Check whether desktop Get Started is visible in header
  const desktopGetStarted = page.locator("header .marketing-btn-primary");
  const isDesktopCtaVisible = await desktopGetStarted.isVisible();
  console.log(`Desktop Get Started CTA visible in topbar: ${isDesktopCtaVisible} (Should be false on mobile!)`);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-pricing-header.png") });
  console.log("Saved iphone15-pricing-header.png");

  // Open mobile menu
  if (isHamburgerVisible) {
    await hamburger.click();
    await page.waitForTimeout(400);
    const drawerCta = page.locator("div.lg\\:hidden .marketing-btn-primary");
    const isDrawerCtaVisible = await drawerCta.isVisible();
    console.log(`Drawer Get Started CTA visible: ${isDrawerCtaVisible} (Should be true!)`);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-mobile-drawer.png") });
    console.log("Saved iphone15-mobile-drawer.png");
    // Close menu
    await hamburger.click();
    await page.waitForTimeout(300);
  }

  console.log("\n=== 2. Testing Modal Overlap & Stacking Context ===");
  // Inject and open SubscriptionGateDialog or test modal
  await page.evaluate(() => {
    // Check if dialog overlay works or simulate modal
    const testModal = document.createElement("div");
    testModal.setAttribute("role", "dialog");
    testModal.setAttribute("aria-modal", "true");
    testModal.setAttribute("id", "test-plan-gate-dialog");
    testModal.className = "fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/65";
    testModal.innerHTML = `
      <div class="w-full max-w-md bg-surface rounded-3xl p-6 shadow-2xl relative text-ink">
        <h2 class="text-xl font-bold">Doctor Telehealth & Care Team</h2>
        <p class="text-sm mt-2 text-ink-soft">Your active plan is Normal (₹1/mo). This feature requires the Pro Plan.</p>
        <button id="modal-action-btn" class="w-full mt-4 marketing-btn-primary">View All Plans & Subscribe</button>
      </div>
    `;
    document.body.appendChild(testModal);
  });
  await page.waitForTimeout(300);

  // Check voice controls visibility when dialog is open
  const voiceControlsOpacity = await page.evaluate(() => {
    const el = document.querySelector(".voice-access-root");
    if (!el) return "none";
    const style = window.getComputedStyle(el);
    return { opacity: style.opacity, visibility: style.visibility, pointerEvents: style.pointerEvents };
  });
  console.log("Voice controls computed style when dialog is open:", voiceControlsOpacity);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-modal-no-overlap.png") });
  console.log("Saved iphone15-modal-no-overlap.png");

  // Clean up modal
  await page.evaluate(() => {
    const el = document.getElementById("test-plan-gate-dialog");
    if (el) el.remove();
  });

  console.log("\n=== 3. Testing App Topbar & Brand Mark ===");
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // Check topbar row height and brand mark
  const topbar = page.locator("header.topbar").first();
  const hasTopbar = await topbar.count() > 0;
  if (hasTopbar) {
    const topbarBox = await topbar.boundingBox();
    console.log("Topbar bounds:", topbarBox);

    const brandMark = page.locator(".brand-mark").first();
    if (await brandMark.count() > 0) {
      const markStyles = await brandMark.evaluate((el) => {
        const s = window.getComputedStyle(el);
        return { bg: s.backgroundColor, color: s.color, border: s.borderColor };
      });
      console.log("Brand mark computed styles:", markStyles);
    }
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-dashboard-topbar.png") });
    console.log("Saved iphone15-dashboard-topbar.png");
  }

  console.log("\n=== 4. Testing Multi-Viewport Viewport Bounds (320px, 360px, 375px, 414px, 430px) ===");
  const widths = [320, 360, 375, 414, 430];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto("http://localhost:3000/pricing", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(300);
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientW = await page.evaluate(() => document.documentElement.clientWidth);
    console.log(`Viewport ${w}px -> ScrollWidth: ${scrollW}, ClientWidth: ${clientW}, Overflow: ${scrollW > clientW ? "FAIL" : "PASS"}`);
  }

  await browser.close();
  console.log("Playwright verification completed successfully!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
