import { chromium } from "playwright";
import path from "path";

const artifactDir = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca";

const captures = [
  { name: "localhost-home-1280px", url: "http://localhost:3000/", width: 1280, height: 900, full: true },
  { name: "localhost-home-390px", url: "http://localhost:3000/", width: 390, height: 844, full: true },
  { name: "localhost-overview-1280px", url: "http://localhost:3000/overview", width: 1280, height: 900, full: true },
  { name: "localhost-pricing-1280px", url: "http://localhost:3000/pricing", width: 1280, height: 900, full: true },
  { name: "localhost-auth-1280px", url: "http://localhost:3000/auth", width: 1280, height: 900, full: false },
  { name: "localhost-auth-signup-1280px", url: "http://localhost:3000/auth?mode=signup", width: 1280, height: 900, full: false },
  { name: "localhost-contact-1280px", url: "http://localhost:3000/contact", width: 1280, height: 900, full: true },
  { name: "localhost-privacy-1280px", url: "http://localhost:3000/privacy", width: 1280, height: 900, full: true },
  { name: "localhost-dashboard-1280px", url: "http://localhost:3000/dashboard", width: 1280, height: 900, full: false },
];

async function capture() {
  const browser = await chromium.launch({ headless: true });

  for (const item of captures) {
    const context = await browser.newContext({
      viewport: { width: item.width, height: item.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    console.log(`Navigating to ${item.url} at ${item.width}x${item.height}...`);
    await page.goto(item.url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);

    const outPath = path.join(artifactDir, `${item.name}.png`);
    await page.screenshot({ path: outPath, fullPage: item.full });
    console.log(`Saved screenshot: ${outPath}`);
    await context.close();
  }

  await browser.close();
  console.log("All page captures completed!");
}

capture().catch((err) => {
  console.error(err);
  process.exit(1);
});
