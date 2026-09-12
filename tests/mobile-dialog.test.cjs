const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

test('mobile portal geometry stays in viewport across family panels and game results', { skip: !fs.existsSync(chromium.executablePath()) ? 'Install Playwright Chromium to run mobile browser regression' : false }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const assets = path.join(__dirname, '../.next/static/css');
    const css = fs.readdirSync(assets).filter(f => f.endsWith('.css')).map(f => fs.readFileSync(path.join(assets, f), 'utf8')).join('\n');
    for (const width of [360, 390, 430]) {
      const page = await browser.newPage({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });
      await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style><div data-slot="dialog-content" class="toolkit-dialog translate-x-[-50%] translate-y-[-50%]" style="top:0;left:0;transform:none;height:100dvh"><div class="tool-tabs">${['Photos','Voice','Family','My AI','Privacy'].map(t => `<button>${t}</button>`).join('')}</div><div class="tool-panel"><section style="height:1100px">Panel</section></div></div>`);
      for (const label of ['Photos', 'Voice', 'Family', 'My AI', 'Privacy']) {
        await page.getByRole('button', { name: label, exact: true }).click();
        const box = await page.locator('[data-slot="dialog-content"]').boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1);
        assert.ok(box.y >= 0);
      }
      assert.ok(await page.locator('[data-slot="dialog-content"]').evaluate(el => el.scrollHeight > el.clientHeight));
      await page.locator('[data-slot="dialog-content"]').evaluate(el => { el.className = 'game-dialog'; el.innerHTML = '<div style="height:1000px">Game result</div><button>Next level</button>'; el.scrollTop = el.scrollHeight; });
      await page.getByRole('button', { name: 'Next level' }).click();
      await page.close();
    }
  } finally { await browser.close(); }
});
