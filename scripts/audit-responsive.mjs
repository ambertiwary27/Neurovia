import { chromium } from "playwright";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

const VIEWPORTS = [
  // Mobile Phones
  { name: "Mobile 320x568 (iPhone SE)", width: 320, height: 568 },
  { name: "Mobile 360x800 (Android Common)", width: 360, height: 800 },
  { name: "Mobile 375x812 (iPhone X/12m)", width: 375, height: 812 },
  { name: "Mobile 390x844 (iPhone 13/14)", width: 390, height: 844 },
  { name: "Mobile 414x896 (iPhone XR/11)", width: 414, height: 896 },
  { name: "Mobile 430x932 (iPhone 15 Pro Max)", width: 430, height: 932 },

  // Mobile Landscape
  { name: "Landscape 844x390 (iPhone Landscape)", width: 844, height: 390 },
  { name: "Landscape 932x430 (Max Landscape)", width: 932, height: 430 },

  // Tablets
  { name: "Tablet 600x960 (7\" Tablet)", width: 600, height: 960 },
  { name: "Tablet 768x1024 (iPad Portrait)", width: 768, height: 1024 },
  { name: "Tablet 820x1180 (iPad Air)", width: 820, height: 1180 },
  { name: "Tablet 1024x768 (iPad Landscape)", width: 1024, height: 768 },
  { name: "Tablet 1024x1366 (iPad Pro Portrait)", width: 1024, height: 1366 },

  // Laptops & Desktops
  { name: "Laptop 1280x720 (720p)", width: 1280, height: 720 },
  { name: "Laptop 1366x768 (Common Laptop)", width: 1366, height: 768 },
  { name: "Laptop 1440x900 (MacBook Pro)", width: 1440, height: 900 },
  { name: "Laptop 1536x864 (Modern HD)", width: 1536, height: 864 },
  { name: "Desktop 1920x1080 (Full HD)", width: 1920, height: 1080 },
  { name: "Desktop 2560x1440 (2K QHD)", width: 2560, height: 1440 },
];

const ROUTES = [
  "/",
  "/auth",
  "/pricing",
  "/contact",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/overview",
  "/preview-screens",
];

async function main() {
  console.log(`Starting Comprehensive Responsive Audit across ${ROUTES.length} routes and ${VIEWPORTS.length} viewports...`);
  const browser = await chromium.launch({ headless: true });
  const results = [];
  let totalTests = 0;
  let totalIssues = 0;

  for (const route of ROUTES) {
    console.log(`\nAuditing route: ${route}`);
    const page = await browser.newPage();

    for (const vp of VIEWPORTS) {
      totalTests++;
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 15000 });
      await page.waitForTimeout(300);

      const metrics = await page.evaluate(() => {
        const docWidth = document.documentElement.scrollWidth;
        const winWidth = window.innerWidth;
        const hasHorizontalOverflow = docWidth > winWidth + 1; // 1px threshold for subpixel

        // Find elements that overflow the viewport horizontally
        const overflowingElements = [];
        const allElements = document.querySelectorAll("*");
        for (const el of allElements) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.right > winWidth + 2) {
            const tag = el.tagName.toLowerCase();
            const cls = (el.className && typeof el.className === "string") ? el.className.split(" ")[0] : "";
            const id = el.id ? `#${el.id}` : "";
            overflowingElements.push(`${tag}${id}${cls ? `.${cls}` : ""} (w:${Math.round(rect.width)}, right:${Math.round(rect.right)}px)`);
            if (overflowingElements.length >= 3) break;
          }
        }

        return {
          winWidth,
          docWidth,
          hasHorizontalOverflow,
          overflowAmount: docWidth - winWidth,
          overflowingElements,
        };
      });

      if (metrics.hasHorizontalOverflow) {
        totalIssues++;
        console.warn(`  ❌ [OVERFLOW] ${vp.name} (${vp.width}px): docWidth=${metrics.docWidth}px (overflow: +${metrics.overflowAmount}px)`);
        console.warn(`     Elements: ${metrics.overflowingElements.join(", ")}`);
        results.push({
          route,
          viewport: vp.name,
          width: vp.width,
          issue: "Horizontal Overflow",
          details: `docWidth=${metrics.docWidth}px vs winWidth=${vp.width}px (+${metrics.overflowAmount}px)`,
          elements: metrics.overflowingElements,
        });
      } else {
        // Pass
      }
    }
    await page.close();
  }

  await browser.close();

  console.log(`\n========================================`);
  console.log(`AUDIT COMPLETE: ${totalTests} viewport tests performed.`);
  console.log(`Issues found: ${totalIssues}`);
  console.log(`========================================\n`);

  if (results.length > 0) {
    console.log("Summary of Issues by Route:");
    const byRoute = {};
    for (const r of results) {
      byRoute[r.route] = (byRoute[r.route] || 0) + 1;
    }
    console.table(byRoute);
  }
}

main().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
