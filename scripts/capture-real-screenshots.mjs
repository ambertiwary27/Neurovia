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

  await browser.close();
  console.log("Screenshot captures completed successfully!");
}

capture().catch((err) => {
  console.error("Capture failure:", err);
  process.exit(1);
});
