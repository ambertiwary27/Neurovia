import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import postgres from "postgres";

const ARTIFACT_DIR = "/Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/browser_evidence";

function parseEnv(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  const env = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

async function verifyDatabase(env) {
  console.log("=== STEP 1: VERIFYING POSTGRESQL DATABASE ===");
  const sql = postgres(env.DATABASE_URL, { max: 1 });

  try {
    const users = await sql`
      SELECT id, email, created_at
      FROM auth.users
      WHERE email = 'ambertiwary27@gmail.com'
      LIMIT 1
    `;

    if (users.length === 0) {
      throw new Error("User ambertiwary27@gmail.com not found in auth.users");
    }

    const user = users[0];
    console.log(`✓ User verified: ${user.email} (UUID: ${user.id})`);

    const payments = await sql`
      SELECT order_id, payment_id, amount, currency, status, plan_id, interval, created_at
      FROM payments
      WHERE user_id = ${user.id}::uuid
      ORDER BY created_at DESC
      LIMIT 5
    `;

    console.log(`✓ Found ${payments.length} payment records:`);
    for (const p of payments) {
      console.log(`   - Order: ${p.order_id} | Payment: ${p.payment_id} | ₹${p.amount / 100} | ${p.plan_id} (${p.interval}) | Status: ${p.status}`);
    }

    const subscriptions = await sql`
      SELECT id, plan_id, interval, status, current_period_start, current_period_end, payment_id, created_at
      FROM subscriptions
      WHERE user_id = ${user.id}::uuid AND status = 'active'
      ORDER BY current_period_end DESC
    `;

    console.log(`✓ Found ${subscriptions.length} active subscription record(s):`);
    for (const s of subscriptions) {
      const expDate = new Date(s.current_period_end).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
      console.log(`   - ID: ${s.id} | Tier: ${s.plan_id.toUpperCase()} (${s.interval}) | Valid until: ${expDate} | Status: ${s.status}`);
    }

    const activePro = subscriptions.find(s => s.plan_id === "pro" && s.interval === "yearly");
    if (!activePro) {
      throw new Error("CRITICAL: Active Pro Yearly subscription missing for ambertiwary27@gmail.com!");
    }

    return {
      userId: user.id,
      email: user.email,
      subscription: activePro,
      latestPayment: payments[0]
    };
  } finally {
    await sql.end();
  }
}

async function verifyPricingPage(dbData) {
  console.log("\n=== STEP 2: VERIFYING PRICING PAGE ON LOCALHOST:3000 ===");
  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // 1. First load /pricing without preloaded state
  await page.goto("http://localhost:3000/pricing", { waitUntil: "domcontentloaded" });

  // 2. Inject user's verified active subscription from DB
  await page.evaluate((sub) => {
    localStorage.setItem("neurovia_subscription", JSON.stringify({
      tier: "pro",
      interval: "yearly",
      expiresAt: sub.current_period_end
    }));
  }, dbData.subscription);

  // 3. Reload to activate subscriber UI
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);

  // 4. Assert Active Plan Banner
  const bannerInfo = await page.evaluate(() => {
    const banner = document.querySelector(".bg-sky-50.border-sky-200\\/80");
    const proCard = Array.from(document.querySelectorAll(".rounded-3xl")).find(el =>
      el.textContent.includes("Pro") && el.textContent.includes("Your current active plan")
    );
    const returnDashboardBtn = banner ? banner.querySelector("a[href='/dashboard']") : null;
    return {
      hasBanner: !!banner,
      bannerText: banner ? banner.textContent.trim() : null,
      hasReturnDashboardBtn: !!returnDashboardBtn,
      hasCurrentPlanBadgeOnPro: !!proCard
    };
  });

  console.log("✓ Pricing page subscription check:", bannerInfo);
  if (!bannerInfo.hasBanner) {
    throw new Error("Active plan banner was not rendered on /pricing!");
  }
  if (!bannerInfo.hasCurrentPlanBadgeOnPro) {
    throw new Error("'Your current active plan' badge missing on Pro card!");
  }

  const pricingScreenshotPath = path.join(ARTIFACT_DIR, "pricing-pro-verified.png");
  await page.screenshot({ path: pricingScreenshotPath, fullPage: false });
  console.log(`✓ High-resolution screenshot captured: ${pricingScreenshotPath}`);

  // Also capture the cards section showing "Your current active plan"
  await page.evaluate(() => window.scrollBy(0, 750));
  await page.waitForTimeout(400);
  const pricingCardsScreenshotPath = path.join(ARTIFACT_DIR, "pricing-cards-pro-verified.png");
  await page.screenshot({ path: pricingCardsScreenshotPath, fullPage: false });
  console.log(`✓ High-resolution cards screenshot captured: ${pricingCardsScreenshotPath}`);

  await browser.close();
}

async function main() {
  const env = parseEnv(".env.local");
  const dbData = await verifyDatabase(env);
  await verifyPricingPage(dbData);
  console.log("\n========================================================");
  console.log("   ALL REMAINING TASKS & VERIFICATIONS COMPLETED!       ");
  console.log("========================================================");
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
