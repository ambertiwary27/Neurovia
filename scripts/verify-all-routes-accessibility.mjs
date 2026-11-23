import { chromium } from "playwright";

const routes = [
  "/",
  "/overview",
  "/pricing",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/contact",
  "/auth",
];

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();

  console.log("Checking accessibility across all marketing routes...");
  let totalViolations = 0;

  for (const route of routes) {
    const url = `http://localhost:3000${route}`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);

    // Inject axe-core
    await page.addScriptTag({
      url: "https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js",
    });

    const results = await page.evaluate(async () => {
      // @ts-ignore
      return await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      });
    });

    if (results.violations.length === 0) {
      console.log(`✓ ${route}: 0 violations`);
    } else {
      console.error(`✗ ${route}: ${results.violations.length} violations`);
      results.violations.forEach((v) => {
        console.error(`  - [${v.id}] ${v.help} (nodes: ${v.nodes.length})`);
        v.nodes.forEach((n) =>
          console.error(`    Target: ${n.target.join(", ")} | Summary: ${n.failureSummary}`)
        );
      });
      totalViolations += results.violations.length;
    }
  }

  await browser.close();

  if (totalViolations > 0) {
    console.error(`Failed with ${totalViolations} total accessibility violations.`);
    process.exit(1);
  } else {
    console.log("All routes passed WCAG 2.2 AA accessibility audit with 0 violations!");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
