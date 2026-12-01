# Neurovia — Owner Manual Security Checklist

These settings live in external service dashboards or environment configurations and **must be completed manually by the repository owner**.

---

## 1. Rotate the Exposed Fast2SMS API Key Immediately

An old Fast2SMS API key remains readable in historical commits (for example, commit `e2ae0ac` / `d6843f1`, `app/api/state/route.ts`). Once rotated, rewriting Git history is unnecessary.

1. Log in to **Fast2SMS** → **Dev API** (or **API Keys**).
2. **Revoke / Regenerate** the API key immediately so the historical key stops working.
3. Review **Fast2SMS Usage / Delivery Logs** for any SMS messages you did not send.
4. Go to **Vercel → Project (`neurovia`) → Settings → Environment Variables**, update `FAST2SMS_API_KEY` for **Production** only (never store it in Git or `.env.example`).
5. Trigger a **Redeploy** in Vercel and test one SOS text end-to-end.

---

## 2. GitHub Repository & Account Security

1. Open your GitHub repository → **Settings → Code security** (or **Advanced Security**):
   - Turn on **Secret scanning**.
   - Turn on **Push protection**.
   - Turn on **Dependabot alerts**.
   - Turn on **Dependabot security updates**.
2. Open repository **Settings → Branches** (or **Rules → Rulesets** targeting `main`):
   - Add a branch protection rule / ruleset for `main`.
   - Require a **Pull Request** before merging.
   - Require status checks to pass before merging (including the `.github/workflows/security.yml` checks).
   - **Block force pushes** and restrict branch deletion.
3. Open **GitHub Account Settings** (profile menu → **Settings → Password and authentication**):
   - Enable **Two-factor authentication (2FA)**.

---

## 3. Supabase Authentication Hardening

1. Open **Supabase Dashboard** → **neurovia** project → **Authentication → Sign In / Providers** (and **Password** settings):
   - Turn on **Leaked password protection** (HaveIBeenPwned check, if available on your plan).
   - Set **Minimum password length** to **10** characters or more.

---

## 4. Vercel Environment Variables & Non-Production Keys

Open **Vercel → Project (`neurovia`) → Settings → Environment Variables**:

1. **Webhook secret:** Add `RAZORPAY_WEBHOOK_SECRET` (copied from Razorpay webhook configuration in Step 5) for Production (and Preview/Development if testing webhooks).
2. **Distributed rate limiting (Upstash Redis):** Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Without these variables, Neurovia falls back to per-instance in-memory rate limiting and logs a startup warning.
3. **Razorpay non-production rule:** Ensure **Preview** and **Development** environments use **Razorpay test keys** (`rzp_test_...` for `RAZORPAY_KEY_ID` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` and the corresponding test `RAZORPAY_KEY_SECRET`) — never live keys outside **Production**.
4. **Payment simulation guard:** Confirm `ALLOW_PAYMENT_SIMULATION` is **NOT** set to `true` in **Production**.
5. **CSP emergency fallback switch (`CSP_REPORT_ONLY`):** Defaults to `false` (enforced `Content-Security-Policy`). If a page breaks in production due to a CSP rule, set `CSP_REPORT_ONLY=true` in Vercel Environment Variables and redeploy to temporarily switch `proxy.ts` to `Content-Security-Policy-Report-Only` while fixing the rule.
6. **Turnstile emergency bypass (`TURNSTILE_REQUIRED`):** Defaults to `true`. Only set `TURNSTILE_REQUIRED=false` in Vercel if Turnstile verification must be temporarily bypassed; every skipped request logs a server warning.

---

## 5. Razorpay Webhook Registration

1. Open **Razorpay Dashboard → Account & Settings → Webhooks → + Add New Webhook**.
2. Set the Webhook URL to your production endpoint:
   `https://neurovia-care.vercel.app/api/subscription/webhook`
3. Generate/enter a strong **Webhook Secret**.
4. Subscribe to events:
   - `payment.captured`
   - `payment.failed`
5. Save the webhook and copy the **Webhook Secret** into Vercel (`RAZORPAY_WEBHOOK_SECRET`) from Step 4.

---

## 6. Deferred Dependabot Updates (Reference)

- **`@types/node` (`22.19.19` → `26.6.6`):** Deferred because `package.json` sets `"engines": { "node": "22.x" }` to match Vercel's Node 22 runtime; bumping Node types to 26 could allow APIs unavailable on Node 22.
- **`vinext` (`0.0.50` → `1.4.6`):** Deferred because it is a `0.x` → `1.x` major upgrade of a historical `vite.config.ts` devDependency excluded from the Next.js runtime.
- **`eslint` (`9.39.4` → `10.15.0`):** Deferred due to peer conflict with `eslint-plugin-react@7.37.5` (`eslint@"^3..^9.7"`) under `eslint-config-next@16.4.6`; upgrade only once `eslint-config-next` ships full ESLint 10 plugin support.
- **`supabase` (`2.117.0` → `3.2.0`):** Deferred `2.x` → `3.x` major CLI devDependency upgrade (note: `@supabase/supabase-js` remains on `2.116.0`).
- **`playwright` (`1.63.0` → `1.65.1`):** Deferred — download blocked (browser binary download stalled locally); keep `1.63.0` until `npx playwright install chromium webkit` completes in CI or on a faster network.

