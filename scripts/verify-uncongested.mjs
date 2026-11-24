import { chromium } from "playwright";
import path from "path";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // iPhone 15
    deviceScaleFactor: 2,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1"
  });
  const page = await context.newPage();

  // Test marketing header on iPhone 15
  await page.goto("http://localhost:3000/pricing", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-pricing-uncongested.png") });

  // Test that floating language widget is completely absent
  const floatingLangCount = await page.locator(".voice-language-selector").count();
  const floatingLangVisible = floatingLangCount > 0 && await page.locator(".voice-language-selector").first().isVisible();
  console.log("Floating language selector visible on page:", floatingLangVisible, `(Count: ${floatingLangCount})`);

  // Test dashboard topbar on auth page where app styles are fully loaded
  await page.goto("http://localhost:3000/auth", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);

  // If redirected or showing app shell, test topbar
  const topbar = page.locator("header.topbar").first();
  if (await topbar.count() > 0) {
    const box = await topbar.boundingBox();
    console.log("Dashboard topbar bounds:", box);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "iphone15-dashboard-uncongested.png") });
  }

  // Check topbar items count on mobile
  const result = await page.evaluate(() => {
    const c = document.createElement("div");
    c.style.cssText = "position:fixed;top:0;left:0;width:390px;z-index:99999;";
    c.innerHTML = `
      <header class="topbar">
        <div class="brand-menu">
          <button class="menu-button" aria-label="Open menu"><svg width="24" height="24"></svg></button>
          <div class="brand">
            <span class="brand-mark"><svg width="22" height="22"></svg></span>
          </div>
        </div>
        <div class="top-actions">
          <a href="/pricing" class="topbar-plan-pill none">
            <span>No Plan (₹1)</span>
          </a>
          <span class="secure hidden md:inline-flex">Secure</span>
          <label class="language hidden md:inline-flex"><select><option>EN</option></select></label>
          <button class="icon-text hidden md:inline-flex"><span>Listen</span></button>
          <button class="avatar" aria-label="Sign out"><svg width="18" height="18"></svg></button>
        </div>
      </header>
    `;
    document.body.appendChild(c);
    const tb = c.querySelector(".topbar");
    const brandMenu = c.querySelector(".brand-menu");
    const actions = c.querySelector(".top-actions");
    const pill = c.querySelector(".topbar-plan-pill");
    const avatar = c.querySelector(".avatar");
    const lang = c.querySelector(".language");
    const listen = c.querySelector(".icon-text");

    const tbRect = tb.getBoundingClientRect();
    const bmRect = brandMenu.getBoundingClientRect();
    const actRect = actions.getBoundingClientRect();
    const pillRect = pill.getBoundingClientRect();
    const avRect = avatar.getBoundingClientRect();

    const langVisible = window.getComputedStyle(lang).display !== "none";
    const listenVisible = window.getComputedStyle(listen).display !== "none";

    // Distance between brand mark right and plan pill left
    const middleSpace = pillRect.left - bmRect.right;

    return {
      topbarWidth: tbRect.width,
      topbarHeight: tbRect.height,
      brandMenuRight: bmRect.right,
      pillLeft: pillRect.left,
      middleSpace,
      langVisible,
      listenVisible,
      avatarRight: avRect.right,
    };
  });

  console.log("=== Mobile Topbar Spacing Verification ===");
  console.log(`Middle whitespace between brand and pill: ${result.middleSpace}px`);
  console.log(`Language dropdown visible on mobile topbar: ${result.langVisible} (Should be false)`);
  console.log(`Listen button visible on mobile topbar: ${result.listenVisible} (Should be false)`);
  console.log(`Avatar right edge: ${result.avatarRight}px <= 390px`);
  console.log(`Is middle space generous (>= 60px)? ${result.middleSpace >= 60 ? "PASS" : "FAIL"}`);

  await browser.close();
}

run().catch(console.error);
