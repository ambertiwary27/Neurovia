import { chromium } from "playwright";
import path from "path";

const artifactDir = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca";

const viewports = [
  { name: "hero-step3-390px", width: 390, height: 844 },
  { name: "hero-step3-768px", width: 768, height: 1024 },
  { name: "hero-step3-1280px", width: 1280, height: 900 },
  { name: "hero-step3-1536px", width: 1536, height: 960 },
];

async function captureStep3() {
  const browser = await chromium.launch({ headless: true });

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    console.log(`Capturing ${vp.name} (${vp.width}x${vp.height})...`);
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    
    // Wait for animations and layout
    await page.waitForTimeout(500);

    const outPath = path.join(artifactDir, `${vp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`Saved: ${outPath}`);
    await context.close();
  }

  await browser.close();
  console.log("All Step 3 captures completed successfully!");
}

captureStep3().catch((err) => {
  console.error("Capture failed:", err);
  process.exit(1);
});
