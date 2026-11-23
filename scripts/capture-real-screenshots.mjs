import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const outDir = path.resolve("public/screenshots");
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function capture() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1200 },
    deviceScaleFactor: 2, // 2x crisp retina resolution
  });
  const page = await context.newPage();
  console.log("Navigating to preview-screens...");
  await page.goto("http://localhost:3000/preview-screens", { waitUntil: "networkidle" });

  // 1. Patient phone frame
  const phone = await page.locator("#patient-phone-frame");
  await phone.screenshot({ path: path.join(outDir, "hero-patient-phone.png") });
  console.log("Captured hero-patient-phone.png");

  // 2. Caregiver laptop frame
  const laptop = await page.locator("#caregiver-laptop-frame");
  await laptop.screenshot({ path: path.join(outDir, "hero-caregiver-laptop.png") });
  console.log("Captured hero-caregiver-laptop.png");

  // 3. Reminders detail frame
  const reminders = await page.locator("#reminders-detail-frame");
  await reminders.screenshot({ path: path.join(outDir, "reminders-feature.png") });
  console.log("Captured reminders-feature.png");

  // 4. Activities detail frame
  const activities = await page.locator("#activities-detail-frame");
  await activities.screenshot({ path: path.join(outDir, "activities-feature.png") });
  console.log("Captured activities-feature.png");

  // 5. Vault detail frame
  const vault = await page.locator("#vault-detail-frame");
  await vault.screenshot({ path: path.join(outDir, "vault-feature.png") });
  console.log("Captured vault-feature.png");

  // 6. Safety detail frame
  const safety = await page.locator("#safety-detail-frame");
  await safety.screenshot({ path: path.join(outDir, "safety-feature.png") });
  console.log("Captured safety-feature.png");

  // 7. Care circle detail frame
  const circle = await page.locator("#circle-detail-frame");
  await circle.screenshot({ path: path.join(outDir, "circle-feature.png") });
  console.log("Captured circle-feature.png");

  await browser.close();
  console.log("Screenshot captures completed successfully!");
}

capture().catch((err) => {
  console.error("Capture failure:", err);
  process.exit(1);
});
