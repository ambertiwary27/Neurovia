import test from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit, devices } from "playwright";

const BASE_URL = "http://localhost:3000";

// Test suite for Chromium (Chrome / Edge engine) and WebKit (Safari engine)
for (const [engineName, browserType] of [["Chromium (Chrome)", chromium], ["WebKit (Safari macOS)", webkit]]) {
  test(`${engineName}: Password eye button toggles visibility, Enter key submits, and error displays cleanly`, async () => {
    const browser = await browserType.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      // 1. Open Auth page and wait for full hydration
      const response = await page.goto(`${BASE_URL}/auth`, { waitUntil: "load" });
      assert.equal(response?.status(), 200, "Auth page must return 200");

      // 2. Locate password input & eye toggle button
      const passwordInput = page.locator("#auth-password");
      const toggleBtn = page.locator(".password-toggle-btn");

      await passwordInput.waitFor({ state: "visible", timeout: 8000 });
      await toggleBtn.waitFor({ state: "visible", timeout: 8000 });

      await page.waitForTimeout(400);

      // 3. Verify initial state is "password"
      let inputType = await passwordInput.getAttribute("type");
      assert.equal(inputType, "password", "Default password type must be 'password'");

      // 4. Fill in a sample password
      await passwordInput.fill("SamplePass123!");
      assert.equal(await passwordInput.inputValue(), "SamplePass123!");

      // 5. Click the eye button to show password
      await toggleBtn.click();

      // Verify type becomes "text" instantly
      inputType = await passwordInput.getAttribute("type");
      assert.equal(inputType, "text", "Password input type must change to 'text' when eye is clicked");
      assert.equal(await toggleBtn.getAttribute("aria-label"), "Hide password");

      // 6. Click again to hide password
      await toggleBtn.click();
      inputType = await passwordInput.getAttribute("type");
      assert.equal(inputType, "password", "Password input type must return to 'password' on second click");
      assert.equal(await toggleBtn.getAttribute("aria-label"), "Show password");

      // 7. Verify Enter key on email field submits form
      const emailInput = page.locator("#auth-email");
      await emailInput.fill("test-invalid@example.com");
      await emailInput.press("Enter");

      // 8. Verify error box appears with clean message
      const errorBox = page.locator(".auth-error-box");
      await errorBox.waitFor({ state: "visible", timeout: 10000 });
      const errorText = await errorBox.textContent();
      const usingPlaceholderSupabase =
        Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder"));
      const hasValidAuthError =
        errorText?.includes("Invalid email or password") ||
        errorText?.includes("credentials") ||
        errorText?.includes("confirm");
      const hasExpectedPlaceholderNetworkError =
        usingPlaceholderSupabase &&
        (errorText?.includes("Failed to fetch") || errorText?.includes("Load failed"));
      assert.ok(
        hasValidAuthError || hasExpectedPlaceholderNetworkError,
        `Error box must display clear message. Got: ${errorText}`
      );

      // 9. Verify button is not permanently stuck on busy
      const submitBtn = page.locator("button.auth-submit");
      await submitBtn.waitFor({ state: "visible" });
      const btnDisabled = await submitBtn.getAttribute("disabled");
      assert.equal(btnDisabled, null, "Submit button must re-enable after failed authentication");
    } finally {
      await page.close();
      await context.close();
      await browser.close();
    }
  });
}

// Dedicated test for WebKit (Safari iPhone Mobile)
test("WebKit (Safari iPhone): Mobile viewport password eye toggle and responsive layout", async () => {
  const browser = await webkit.launch({ headless: true });
  const iPhone = devices["iPhone 14"];
  const context = await browser.newContext({ ...iPhone });
  const page = await context.newPage();

  try {
    const response = await page.goto(`${BASE_URL}/auth`, { waitUntil: "load" });
    assert.equal(response?.status(), 200, "Mobile auth page must return 200");

    const passwordInput = page.locator("#auth-password");
    const toggleBtn = page.locator(".password-toggle-btn");

    await passwordInput.waitFor({ state: "visible", timeout: 8000 });
    await toggleBtn.waitFor({ state: "visible", timeout: 8000 });
    await page.waitForTimeout(400);

    // Initial type
    assert.equal(await passwordInput.getAttribute("type"), "password");

    // Tap eye button on iPhone
    await toggleBtn.tap();
    assert.equal(await passwordInput.getAttribute("type"), "text", "Mobile tap must toggle password to text");

    // Tap eye button again
    await toggleBtn.tap();
    assert.equal(await passwordInput.getAttribute("type"), "password", "Mobile tap must toggle password back to password");
  } finally {
    await page.close();
    await context.close();
    await browser.close();
  }
});
