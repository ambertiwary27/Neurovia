# Neurovia — Owner Step-by-Step Security Checklist

Follow these steps in order. Take your time—do **not** paste any passwords, API keys, or tokens into chat, emails, GitHub issues, or documents. Whenever a step gives you a new key, **paste it only into the Vercel box**.

---

## [ ] 0. Add Cloudflare Turnstile keys to Vercel (Required for Sign-In)

- **Why:** In Production, `/api/auth/login`, `/api/auth/signup`, and `/api/auth/reset-password` require Turnstile verification. Without the two keys in Vercel, users see "Sign-in is temporarily unavailable."
- **Where to click:**
  1. Log in to **Cloudflare Dashboard** → left sidebar **Turnstile** → **Add widget**.
  2. Log in to **Vercel** → **Neurovia** → **Settings** → **Environment Variables**.
- **What to do:**
  1. In Cloudflare Turnstile, name the widget `Neurovia Production`, add hostname `neurovia-care.vercel.app` (and your custom domain later), pick **Managed**, and click **Create**.
  2. You should see a **Site Key** and a **Secret Key**.
  3. In Vercel → **Environment Variables**, add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (check **Production** only) and paste the **Site Key**.
  4. Add `TURNSTILE_SECRET_KEY` (check **Production** only, mark **Sensitive**) and paste the **Secret Key**.
  5. For **Preview** deployments (because real widgets only work on listed hostnames), add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = `1x00000000000000000000AA` and `TURNSTILE_SECRET_KEY` = `1x0000000000000000000000000000000AA` (check **Preview** only).
  6. Go to **Vercel → Deployments**, click `...` on the latest Production deployment → **Redeploy** (required because `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is baked in at build time).
  7. Open `https://neurovia-care.vercel.app/auth` and test **Sign up**, **Sign in**, **Sign out**, and **Reset password**.
- **How to know it worked:** The Turnstile widget renders on `/auth` and all four auth flows succeed without errors.
- **If it goes wrong:** Open **Vercel → Logs (Runtime Logs)** and look for `[Turnstile]`. If `TURNSTILE_SECRET_KEY is not set` appears, re-check the environment variable scope and redeploy. If the browser console shows a Turnstile `Refused to...` CSP error, check `challenges.cloudflare.com` in `lib/security/csp.ts` (do not loosen `script-src` beyond `https://challenges.cloudflare.com`).

---

## [ ] 0b. Apply the caregiver check-in database migration

- **Why:** Adds the `caregiver_checkins` table and RLS policies in Supabase.
- **What to do:** Open **Supabase Dashboard → SQL Editor**, paste the contents of `supabase/migrations/20261202000000_caregiver_checkins.sql`, and click **Run**.
- **Note for later:** Doctor video rooms currently use `https://meet.jit.si/<room>`; consider moving to a self-hosted private Jitsi server later.

---

## [ ] 1. Rotate the leaked Fast2SMS key (Most Urgent)

- **Why:** An old Fast2SMS key was committed in earlier Git history (`app/api/state/route.ts`), so anyone who can view repository history could read it until it is replaced.
- **Where to click:**
  1. Log in to **Fast2SMS** → **Dev API** (left menu → **Dev API / API Keys**).
  2. Log in to **Vercel** → **Neurovia project** → **Settings** → **Environment Variables**.
  3. Open **Vercel** → **Deployments**.
- **What to do:**
  1. In Fast2SMS, click **Regenerate** or **Revoke** on the existing API key and copy the new key.
  2. In Vercel → **Environment Variables**, edit `FAST2SMS_API_KEY` (check only **Production**), **paste it only into the Vercel box**, and click **Save**.
  3. Go to **Deployments**, click `...` on the latest Production deployment → **Redeploy**.
  4. Log in to your app as a patient/caregiver and trigger **one test SOS alert** to make sure an SMS still sends cleanly.
  5. Return to Fast2SMS → **SMS History / Delivery Logs** and review recent messages for anything you did not send.
  6. Open `.gitleaksignore` in the repo and replace `YYYY-MM-DD` in `# TODO: date of revocation:` with today's date (commit that tiny edit cleanly; do **not** put any key in the file).
- **How to know it worked:** One test SOS SMS arrives on the phone, Fast2SMS shows the new key active, and no unknown SMS charges appear in Fast2SMS history.
- **If it goes wrong:** If SOS SMS fails after redeploy, re-check for trailing spaces in Vercel's `FAST2SMS_API_KEY` value and redeploy again; phone/WhatsApp direct SOS links continue to work as fallback.

---

## [ ] 2. Turn on Two-Factor Authentication on your GitHub account

- **Why:** If someone guesses your GitHub password, two-factor authentication (2FA) stops them from accessing the code or secrets.
- **Where to click:** GitHub top-right profile picture → **Settings** → **Password and authentication**.
- **What to do:**
  1. Under **Two-factor authentication**, click **Enable two-factor authentication**.
  2. Scan the QR code with an authenticator app (Google Authenticator, 1Password, Apple Passwords, or Authy).
  3. Download or write down your **recovery codes** and save them offline (not in the repo).
- **How to know it worked:** GitHub shows `Two-factor authentication: Enabled` under Password and authentication.
- **If it goes wrong:** If your phone code fails, check that your phone's clock is set to automatic time and re-scan the QR code before confirming.

---

## [ ] 3. Turn on GitHub Code Security protections

- **Why:** These built-in GitHub checks stop accidental secret pushes and notify you if a package gets a security fix.
- **Where to click:** GitHub repository (**Neurovia**) → **Settings** → **Code security** (under *Security*).
- **What to do:**
  1. Turn on **Dependabot alerts** (**Enable**).
  2. Turn on **Dependabot security updates** (**Enable**).
  3. Turn on **Secret scanning** (**Enable**, if available on your repo plan).
  4. Turn on **Push protection** (**Enable**, if available alongside Secret scanning).
- **How to know it worked:** Each enabled item shows a green **Enabled** status badge under Code security.
- **If it goes wrong:** If Secret scanning / Push protection says it requires a paid or public repo, keep `.husky/pre-commit` enabled locally and `.github/workflows/security.yml` running on every push.

---

## [ ] 4. Protect the `main` branch on GitHub

- **Why:** Protecting `main` prevents accidental direct commits or broken code from going straight to Production without checks passing.
- **Where to click:** GitHub repository → **Settings** → **Branches** → **Add branch protection rule** (or **Rules → Rulesets → New branch ruleset** targeting `main`).
- **What to do:**
  1. Enter branch name pattern `main`.
  2. Check **Require a pull request before merging**.
  3. Check **Require status checks to pass before merging**, search for and select `Secret Scan, Dependency Audit & CI` (from `.github/workflows/security.yml`).
  4. Make sure **Allow force pushes** is unchecked (blocked).
  5. Click **Create** / **Save changes**.
- **How to know it worked:** Branch rules list `main` as protected and direct pushes to `main` are refused by GitHub.
- **If it goes wrong:** If `Secret Scan, Dependency Audit & CI` does not appear in the search box yet, push your first PR branch so GitHub runs the workflow once, then select it here.

---

## [ ] 5. Harden Supabase password settings

- **Why:** Requiring longer passwords and blocking known leaked passwords reduces account takeover risk.
- **Where to click:** **Supabase Dashboard** → Neurovia project → **Authentication** → **Sign In / Providers** → scroll to **Password** (or **Authentication → Settings**).
- **What to do:**
  1. Set **Minimum password length** to `10`.
  2. Turn on **Prevent use of leaked passwords** (**Leaked password protection**), then click **Save**.
- **How to know it worked:** Trying to sign up on `/auth` with a short or compromised test password is rejected cleanly.
- **If it goes wrong:** If **Leaked password protection** is grayed out because it requires Supabase Pro Plan, keep minimum length `10`, keep Cloudflare Turnstile enabled on `/auth`, and remind users in the UI to pick a unique passphrase.

---

## [ ] 6. Configure Vercel environment variables and non-production keys

- **Why:** Upstash Redis enables shared rate limiting across serverless instances, and keeping test keys out of Production prevents fake or mismatched payments.
- **Where to click:**
  1. **Upstash Console** (`console.upstash.com`) → **Create Database** → select a region near India (`ap-south-1` / Mumbai if available) → open the **REST API** tab.
  2. **Vercel** → **Neurovia project** → **Settings** → **Environment Variables**.
- **What to do:**
  1. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from Upstash **REST API** tab and **paste them only into the Vercel box** (select Production, Preview, Development).
  2. Add `RAZORPAY_WEBHOOK_SECRET` (copied in Step 7) and **paste it only into the Vercel box**.
  3. Confirm **Production** uses live Razorpay keys (`rzp_live_...`), while **Preview** and **Development** use Razorpay **test** keys (`rzp_test_...`).
  4. Check all variables to confirm `ALLOW_PAYMENT_SIMULATION` is **NOT** set to `true` in **Production**.
- **How to know it worked:** After redeploying in Step 7, Vercel Runtime Logs no longer show the `[RateLimit] Upstash Redis credentials ... are missing` warning.
- **If it goes wrong:** If you lose a secret value, regenerate it in Upstash or Razorpay and paste the new one into Vercel—never copy secrets into notes or chat.

---

## [ ] 7. Register the Razorpay webhook and verify one test payment

- **Why:** Webhooks ensure paid plans activate even if a user closes their browser immediately after paying.
- **Where to click:** **Razorpay Dashboard** → **Account & Settings** → **Webhooks** → **+ Add New Webhook**.
- **What to do:**
  1. Enter Webhook URL: `https://neurovia-care.vercel.app/api/subscription/webhook`.
  2. Create a strong Webhook Secret and **paste it only into the Vercel box** as `RAZORPAY_WEBHOOK_SECRET` (from Step 6), then redeploy Vercel.
  3. Check events `payment.captured` and `payment.failed`, then click **Create Webhook**.
  4. Switch Razorpay Dashboard to **Test Mode** (using a Preview deployment with `rzp_test_` keys) and complete one test checkout.
- **How to know it worked:** Razorpay webhook delivery logs show HTTP `200`, and the test account's plan switches to active in Neurovia.
- **If it goes wrong:** HTTP `400` or `500` on the webhook usually means `RAZORPAY_WEBHOOK_SECRET` in Vercel does not match Razorpay exactly or Vercel was not redeployed after saving.

---

## [ ] 8. Preview and click through on localhost

- **Why:** Testing the built production bundle locally confirms UI flows, scripts, maps, and payments work under the enforced Content Security Policy before anything is pushed.
- **Where to click:** Open Terminal in the `neurovia` folder, then open `http://localhost:3000` in Chrome/Safari with Developer Console open (**F12** → **Console**).
- **What to do:**
  1. Run these exact commands:
     ```bash
     git checkout security/hardening-2
     npm install
     npm run build
     npm run start
     ```
  2. Open `http://localhost:3000` and press **F12** → **Console** (leave it open).
  3. Sign in with a test account and click through every flow:
     - Home & Pricing pages (check Razorpay script loads)
     - Every Dashboard tab (Overview, Reminders, Caregiver notifications Test Alert, Doctor tab)
     - One Cognitive Game
     - Safety Zone Map (tiles and markers render)
     - Memory Upload
     - Voice Assistant (open mic/overlay)
     - PDF Weekly Report download
     - Language switcher
     - Razorpay Checkout dialog (cancel or complete in test mode)
  4. If any red `"Refused to..."` or `"violates the following Content Security Policy directive"` line appears in Console, copy **only that error message** (not any keys or tokens) to Claude before pushing.
- **How to know it worked:** Every flow works cleanly and the Console shows zero `"Refused to..."` CSP errors.
- **If it goes wrong:** If a browser flow breaks on Production later because of CSP, set `CSP_REPORT_ONLY=true` in Vercel Environment Variables and redeploy as an immediate temporary fallback (see `docs/security-manual-steps.md`).

---

## [ ] 9. Push safely, open a Pull Request, and merge

- **Why:** Pushing to a branch and opening a Pull Request lets CI and Vercel Preview verify everything before `main` or Production changes.
- **Where to click:** Terminal first, then GitHub repository → **Pull requests** → **Compare & pull request**.
- **What to do:**
  1. Only after Step 8 looks clean, run:
     ```bash
     git push -u origin security/hardening-2
     ```
  2. Open a Pull Request into `main` on GitHub.
  3. Wait for the `Secret Scan, Dependency Audit & CI` check to turn **green**.
  4. Open the **Vercel Preview URL** posted on the PR and check that it loads cleanly.
  5. Click **Merge pull request** only after both checks look good.
- **How to know it worked:** GitHub shows the PR merged with a green checkmark, and Vercel begins deploying `main` to Production.
- **If it goes wrong (Rollback):** Go to **Vercel → Deployments**, find the previous working Production deployment, click `...` → **Promote to Production** (or **Instant Rollback**) to revert live traffic in seconds.

---

## [ ] 10. Post-merge live verification

- **Why:** Confirming the real HTTPS deployment catches any environment-variable or HTTPS-only difference after merge.
- **Where to click:**
  1. Open `https://neurovia-care.vercel.app` with **F12 → Console** open.
  2. Open **Vercel → Neurovia project → Logs** (Runtime Logs).
  3. Open `https://securityheaders.com`.
- **What to do:**
  1. Repeat the Step 8 click-through on `https://neurovia-care.vercel.app` (including one SOS/notification check if needed).
  2. Watch **Vercel → Logs** for 15 minutes for unexpected 500 errors or CSP complaints.
  3. Scan `https://neurovia-care.vercel.app` at `https://securityheaders.com` and record the reported grade.
- **How to know it worked:** Pages and features work on the live domain, Logs stay clean for 15 minutes, and `securityheaders.com` shows headers applied.
- **If it goes wrong:** Use `CSP_REPORT_ONLY=true` in Vercel for a CSP block, or roll back the Deployment in Vercel if an API route errors.

---

## [ ] 11. Replace the placeholder contact in `SECURITY.md`

- **Why:** Security researchers need a real monitored email address before the repository is made public.
- **Where to click:** GitHub repository → `SECURITY.md` → **Edit** (or edit locally and commit via PR).
- **What to do:**
  1. Replace `[SECURITY CONTACT EMAIL]` in `SECURITY.md` (and `app/.well-known/security.txt/route.ts` if used) with a dedicated email address you monitor.
- **How to know it worked:** `SECURITY.md` displays the real contact email with no `[SECURITY CONTACT EMAIL]` bracket placeholder left.
- **If it goes wrong:** Keep the repository private until a monitored contact email is in place.

---

## [ ] 12. Set recurring calendar reminders

- **Why:** Routine checks catch expired keys, new package CVEs, and database warnings early.
- **Where to click:** Google Calendar / Apple Calendar.
- **What to do:**
  1. **Every Monday:** Run the 6-step routine in [`docs/security-checklist-weekly.md`](./security-checklist-weekly.md).
  2. **Every 1st of the month:** Open **Supabase → Reports / Advisors** (Security & Performance Advisors) and review any new items.
  3. **Every 90 days:** Rotate operational API keys (`FAST2SMS_API_KEY`, `RAZORPAY_WEBHOOK_SECRET`, Upstash token) in Vercel + provider dashboards.
- **How to know it worked:** All three recurring events appear on your calendar.
- **If it goes wrong:** Even if a week is missed, `.github/workflows/security.yml` and Dependabot continue scanning commits automatically.
