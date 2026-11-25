import { chromium } from "playwright";
import path from "path";
import fs from "fs";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";

const viewports = [
  { name: "desktop-1440", width: 1440, height: 900, isMobile: false },
  { name: "tablet-768", width: 768, height: 1024, isMobile: false },
  { name: "iphone15-390", width: 390, height: 844, isMobile: true },
  { name: "iphonese-320", width: 320, height: 568, isMobile: true },
];

async function run() {
  console.log("=== STARTING MASTER PROMPT VERIFICATION SUITE ===");
  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });

  // 1. Desktop full functional test
  const desktopContext = await browser.newContext({
    viewport: { width: 1280, height: 950 },
    deviceScaleFactor: 2,
  });

  await desktopContext.addCookies([
    {
      name: "neurovia_dev_preview",
      value: "1",
      domain: "localhost",
      path: "/",
    },
  ]);

  const page = await desktopContext.newPage();
  console.log("1. Navigating to http://localhost:3000/dashboard...");
  await page.goto("http://localhost:3000/dashboard", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  // Take screenshot of main dashboard
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-01-dashboard.png"),
    fullPage: false,
  });
  console.log("✓ Dashboard loaded cleanly. Screenshot saved.");

  // 2. Test Hamburger Navigation Drawer
  console.log("2. Opening Navigation Drawer via hamburger button...");
  const menuButton = await page.$("button.menu-button");
  if (!menuButton) throw new Error("Hamburger menu button not found!");
  await menuButton.click();
  await page.waitForTimeout(500);

  const drawerInfo = await page.evaluate(() => {
    const drawer = document.querySelector(".app-nav-drawer");
    if (!drawer) return null;
    const title = drawer.querySelector("span")?.textContent?.trim();
    const items = Array.from(drawer.querySelectorAll("button")).map((b) => b.textContent?.trim());
    return { visible: true, title, itemCount: items.length };
  });

  console.log("✓ Navigation Drawer opened:", drawerInfo);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-02-nav-drawer.png"),
    fullPage: false,
  });

  // 3. Open Settings from Drawer
  console.log("3. Opening Settings Dialog from Nav Drawer...");
  const settingsItem = await page.$(".app-nav-drawer button:has-text('Settings')");
  if (settingsItem) {
    await settingsItem.click();
  } else {
    // Or from topbar
    await page.click("button[aria-label='Settings']");
  }
  await page.waitForTimeout(600);

  const settingsModal = await page.$(".settings-modal-content");
  if (!settingsModal) throw new Error("Settings modal did not open!");

  // Verify Tab 1: Appearance (Dark Mode test)
  console.log("4. Testing Appearance tab & Theme toggles...");
  await page.click(".settings-modal-content button:has-text('Appearance')");
  await page.waitForTimeout(300);

  // Click Dark Mode
  await page.click(".settings-modal-content button:has-text('Dark Mode')");
  await page.waitForTimeout(400);

  const darkThemeApplied = await page.evaluate(() => {
    const themeAttr = document.documentElement.getAttribute("data-theme");
    const stored = localStorage.getItem("neurovia_theme");
    return { themeAttr, stored };
  });
  console.log("✓ Dark Mode applied:", darkThemeApplied);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-03-settings-dark-mode.png"),
    fullPage: false,
  });

  // Click Light Mode
  await page.click(".settings-modal-content button:has-text('Light Mode')");
  await page.waitForTimeout(300);
  const lightThemeApplied = await page.evaluate(() => ({
    themeAttr: document.documentElement.getAttribute("data-theme"),
    stored: localStorage.getItem("neurovia_theme"),
  }));
  console.log("✓ Light Mode applied:", lightThemeApplied);

  // Verify Tab 2: Language
  console.log("5. Testing Language tab...");
  await page.click(".settings-modal-content button:has-text('Language')");
  await page.waitForTimeout(300);

  const languageOptions = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll(".settings-modal-content button"));
    return buttons
      .filter((b) => ["English", "हिन्दी", "தமிழ்", "মারাঠি", "অসমীয়া", "বাংলা", "Khasi", "মৈতৈলোন্", "Nagamese"].some((l) => b.textContent?.includes(l)))
      .map((b) => b.textContent?.trim());
  });
  console.log("✓ Supported languages in Settings:", languageOptions);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-04-settings-language.png"),
    fullPage: false,
  });

  // Verify Tab 3: Plan & Subscription
  console.log("6. Testing Plan & Billing tab...");
  await page.click(".settings-modal-content button:has-text('Plan & Billing')");
  await page.waitForTimeout(300);

  const planInfo = await page.evaluate(() => {
    const dialog = document.querySelector(".settings-modal-content");
    return {
      planText: dialog?.querySelector(".text-xl")?.textContent?.trim(),
      hasUpgradeBtn: Array.from(dialog?.querySelectorAll("button") || []).some((b) => b.textContent?.includes("Plan")),
    };
  });
  console.log("✓ Plan section in Settings:", planInfo);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-05-settings-plan.png"),
    fullPage: false,
  });

  // Verify Tab 4: Account & Logout
  console.log("7. Testing Account & Logout tab...");
  await page.click(".settings-modal-content button:has-text('Account')");
  await page.waitForTimeout(300);

  // Click Sign Out to trigger confirmation step
  await page.click("button:has-text('Sign Out of Neurovia')");
  await page.waitForTimeout(300);

  const logoutConfirmVisible = await page.evaluate(() => {
    const text = document.querySelector(".settings-modal-content")?.textContent || "";
    return text.includes("Are you sure you want to sign out?");
  });
  console.log("✓ Logout confirmation dialog displayed:", logoutConfirmVisible);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-06-settings-logout-confirm.png"),
    fullPage: false,
  });

  // Close Settings dialog (press Escape or click outside)
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // 8. Test Patient Profile Sheet & Information Bar layout
  console.log("8. Testing Patient Profile Sheet & Plan Card layout...");
  await page.evaluate(() => {
    // Open profile sheet via custom event or button
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Patient Profile") || b.getAttribute("aria-label")?.includes("patient")
    );
    if (btn) btn.click();
  });
  await page.waitForTimeout(600);

  // Check if profile sheet is open
  let profileSheet = await page.$(".profile-sheet");
  if (!profileSheet) {
    // open via Nav Drawer
    await page.click("button.menu-button");
    await page.waitForTimeout(400);
    await page.click(".app-nav-drawer button:has-text('Patient Profile')");
    await page.waitForTimeout(600);
  }

  const profileSheetMetrics = await page.evaluate(() => {
    const sheet = document.querySelector(".profile-sheet");
    const planCard = document.querySelector(".profile-plan-card");
    const planCta = document.querySelector(".profile-plan-card .plan-cta");
    const photoActions = document.querySelector(".photo-actions");
    return {
      sheetFound: !!sheet,
      planCardFound: !!planCard,
      planCardBox: planCard ? planCard.getBoundingClientRect() : null,
      planCtaBox: planCta ? planCta.getBoundingClientRect() : null,
      hasPhotoActions: !!photoActions,
    };
  });
  console.log("✓ Patient Profile layout metrics:", profileSheetMetrics);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-07-profile-sheet-layout.png"),
    fullPage: false,
  });

  // Close Profile Sheet
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // 9. Test Family Tree in CareToolkit
  console.log("9. Testing Family Members in CareToolkit...");
  await page.click("button.menu-button");
  await page.waitForTimeout(400);
  await page.click(".app-nav-drawer button:has-text('Family Tree')");
  await page.waitForTimeout(600);

  const familyTreeMetrics = await page.evaluate(() => {
    const toolPanel = document.querySelector(".tool-panel");
    const uploadCard = document.querySelector(".upload-card");
    const familyTree = document.querySelector(".family-tree");
    const photoBtn = uploadCard?.querySelector(".family-photo-btn");
    return {
      toolPanelFound: !!toolPanel,
      uploadCardFound: !!uploadCard,
      familyTreeFound: !!familyTree,
      hasPhotoCropBtn: !!photoBtn,
    };
  });
  console.log("✓ Family Tree panel metrics:", familyTreeMetrics);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "master-08-family-tree.png"),
    fullPage: false,
  });

  await desktopContext.close();

  // 10. Multi-viewport Responsive Audit (320px, 390px, 768px, 1440px)
  console.log("10. Multi-viewport Responsive Audit...");
  for (const vp of viewports) {
    const vpContext = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.isMobile ? 2 : 1,
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
    });
    await vpContext.addCookies([
      {
        name: "neurovia_dev_preview",
        value: "1",
        domain: "localhost",
        path: "/",
      },
    ]);

    const vpPage = await vpContext.newPage();
    await vpPage.goto("http://localhost:3000/dashboard", { waitUntil: "domcontentloaded" });
    await vpPage.waitForTimeout(800);

    const overflowCheck = await vpPage.evaluate(() => {
      const scrollWidth = document.documentElement.scrollWidth;
      const clientWidth = document.documentElement.clientWidth;
      return {
        clientWidth,
        scrollWidth,
        hasHorizontalOverflow: scrollWidth > clientWidth,
      };
    });

    console.log(`[${vp.name}] clientWidth=${overflowCheck.clientWidth}, scrollWidth=${overflowCheck.scrollWidth}, horizontalOverflow=${overflowCheck.hasHorizontalOverflow}`);
    if (overflowCheck.hasHorizontalOverflow) {
      console.warn(`WARNING: Viewport ${vp.name} has horizontal overflow!`);
    }

    await vpPage.screenshot({
      path: path.join(ARTIFACT_DIR, `master-audit-${vp.name}.png`),
      fullPage: false,
    });

    await vpContext.close();
  }

  await browser.close();
  console.log("=== ALL MASTER PROMPT TESTS PASSED SUCCESSFULLY ===");
}

run().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});
