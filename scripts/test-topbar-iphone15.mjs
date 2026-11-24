import { chromium } from "playwright";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, // iPhone 15
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1"
  });

  await page.goto("http://localhost:3000/auth", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);

  // Evaluate topbar rendering using page's own loaded styles
  const topbarInfo = await page.evaluate(() => {
    const container = document.createElement("div");
    container.id = "test-dashboard-container";
    container.style.position = "fixed";
    container.style.top = "0";
    container.style.left = "0";
    container.style.width = "100%";
    container.style.zIndex = "99999";
    container.style.background = "#fff";
    container.innerHTML = `
      <header class="topbar">
        <div class="brand-menu">
          <button class="menu-button" aria-label="Open patient information">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          </button>
          <div class="brand">
            <span class="brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>
            </span>
            <span>
              <b>Neurovia</b>
              <small>Cognitive care, together</small>
            </span>
          </div>
        </div>
        <div class="top-actions">
          <a href="/pricing" class="topbar-plan-pill normal">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            <span>Normal (₹1)</span>
          </a>
          <label class="language">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>
            <select aria-label="Language"><option>English</option></select>
          </label>
          <button class="icon-text" aria-label="Read a summary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/></svg>
            <span>Listen</span>
          </button>
          <button class="avatar" aria-label="Sign out">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </header>
    `;
    document.body.appendChild(container);

    const topbar = container.querySelector(".topbar");
    const actions = container.querySelector(".top-actions");
    const brandMark = container.querySelector(".brand-mark");
    const brandSvg = brandMark.querySelector("svg");
    const listenSpan = container.querySelector(".icon-text span");
    const listenBtn = container.querySelector(".icon-text");
    const avatarBtn = container.querySelector(".avatar");

    const topbarRect = topbar.getBoundingClientRect();
    const actionsRect = actions.getBoundingClientRect();
    const listenRect = listenBtn.getBoundingClientRect();
    const avatarRect = avatarBtn.getBoundingClientRect();

    const markStyle = window.getComputedStyle(brandMark);
    const svgStyle = window.getComputedStyle(brandSvg);
    const spanStyle = window.getComputedStyle(listenSpan);

    return {
      topbarHeight: topbarRect.height,
      topbarWidth: topbarRect.width,
      actionsWidth: actionsRect.width,
      listenTop: listenRect.top,
      avatarTop: avatarRect.top,
      isWrapped: Math.abs(listenRect.top - avatarRect.top) > 5 || listenRect.top > topbarRect.bottom,
      brandMark: {
        bg: markStyle.backgroundColor,
        border: markStyle.borderColor,
        color: markStyle.color,
        svgStroke: svgStyle.stroke,
      },
      listenSpanDisplay: spanStyle.display,
      actionsChildrenOnOneLine: (listenRect.top === avatarRect.top)
    };
  });

  console.log("=== Dashboard Topbar Metrics on iPhone 15 (390px) ===");
  console.log("Topbar dimensions:", `${topbarInfo.topbarWidth}px x ${topbarInfo.topbarHeight}px`);
  console.log("Is top-actions wrapped to row 2?", topbarInfo.isWrapped);
  console.log("Actions on one line?", topbarInfo.actionsChildrenOnOneLine);
  console.log("Listen button text display:", topbarInfo.listenSpanDisplay, "(Should be none on mobile)");
  console.log("Brand mark styling:", topbarInfo.brandMark);

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
