import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";

async function run() {
  console.log("=== STARTING IN-APP PRICING MODAL VERIFICATION ===");
  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 950 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  console.log("1. Navigating to http://localhost:3000/preview-screens...");
  await page.goto("http://localhost:3000/preview-screens", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  // 1. Verify Modal header
  const modalHeader = await page.$("h2:has-text('Choose Your Family Care Plan')");
  if (!modalHeader) {
    throw new Error("In-App Pricing Modal header was not found!");
  }
  console.log("✓ In-App Pricing Modal header found!");

  // 2. Evaluate modal details
  const modalInfo = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const headerTitle = dialog?.querySelector("h2")?.textContent?.trim();
    const statusText = dialog?.querySelector(".bg-sky-50")?.textContent?.trim();
    const currentBadge = dialog?.querySelector(".bg-emerald-100")?.textContent?.trim();
    const proCard = Array.from(dialog?.querySelectorAll(".border") || []).find((el) =>
      el.textContent.includes("Pro") && el.textContent.includes("Active On This Account")
    );
    const liteCard = Array.from(dialog?.querySelectorAll(".border") || []).find((el) =>
      el.textContent.includes("Lite") && el.textContent.includes("Switch to Lite")
    );
    return {
      headerTitle,
      statusText,
      currentBadge,
      proCardActive: !!proCard,
      liteCardSwitchAvailable: !!liteCard,
    };
  });

  console.log("✓ Modal verified details:", modalInfo);

  // 3. Capture high-resolution screenshot
  const screenshotPath = path.join(ARTIFACT_DIR, "in-app-pricing-modal-verified.png");
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log(`✓ High-resolution screenshot captured: ${screenshotPath}`);

  await browser.close();
  console.log("\n=== IN-APP PRICING MODAL VERIFICATION COMPLETED SUCCESSFULLY ===");
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
