# Neurovia Production Deployment & Manual Administration Steps

**Date:** November 22, 2026  
**Notice:** Follow these operational steps to apply database migrations, configure production secrets, and push git phase branches.

---

## 1. Git Push Phase Branches to GitHub

Because the local git remote requires user authentication, all 6 phase branches are committed cleanly locally. Execute the following commands in your terminal to push each phase branch to GitHub:

```bash
cd /Users/amberkumartiwary/Desktop/neurovia

# Push Phase 1: P0 Critical Security and Payment Fixes
git push -u github fix/phase-1-p0

# Push Phase 2: P1 Security, Privacy, and Access Control
git push -u github fix/phase-2-p1

# Push Phase 3: P2 API, Validation, and Data Privacy
git push -u github fix/phase-3-p2

# Push Phase 4: Medical Claims, Content, and UX
git push -u github fix/phase-4-claims-ux

# Push Phase 5: Code Quality, Accessibility, and Performance
git push -u github fix/phase-5-quality

# Push Phase 6: Full Verification and Delivery
git push -u github fix/phase-6-verification
```

*(Note: If your git remote is named `origin`, replace `github` with `origin` in the commands above).*

---

## 2. Fast2SMS Credential Rotation (P0 Security Action)

The Fast2SMS key previously present in the repository code must be rotated immediately:
1. Log into your [Fast2SMS Console](https://www.fast2sms.com/).
2. Navigate to **Dev API** $\rightarrow$ **API Keys**.
3. Generate a new API key and revoke the previous key.
4. Set the new key in your production environment variables (e.g. Vercel Project Settings):
   ```env
   FAST2SMS_API_KEY="your_new_fast2sms_api_key_here"
   ```

---

## 3. Apply Supabase Database Migrations

Apply the three new SQL migrations using the Supabase CLI or SQL Editor:

1. `supabase/migrations/20261122000000_payments_subscriptions.sql`
   - Creates `payments` and `subscriptions` tables with strict RLS policies.
2. `supabase/migrations/20261122000001_doctor_verification_linking.sql`
   - Adds `doctor_approved_at` to `doctor_patient_links` and defaults status to `pending`.
3. `supabase/migrations/20261122000002_patient_secrets.sql`
   - Creates the isolated `patient_secrets` table with restrictive RLS.

To apply via Supabase CLI:
```bash
supabase db push
```
Or paste the contents of each file directly into the **Supabase Dashboard $\rightarrow$ SQL Editor**.

---

## 4. Revoke Public PostgREST Schema Exposure (Data API Bypass Defense)

Neurovia connects to PostgreSQL directly from Next.js server runtime using `DATABASE_URL` with transaction-bound RLS. The browser frontend never directly queries Supabase Data API tables. To enforce defense-in-depth:

1. Open the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings** $\rightarrow$ **API**.
3. Under **PostgREST Settings** $\rightarrow$ **Exposed schemas**:
   - Remove `public` from the exposed schemas list (or set to an empty schema if you only use Supabase Auth and Storage).
4. Save changes. This prevents any external client from querying database tables via the anon API key.

---

## 5. Doctor Verification CLI Procedure

When a licensed doctor registers and requests linkage to a patient, run the verification CLI tool to audit and approve the license:

```bash
# List unverified doctor link requests
DATABASE_URL="postgresql://..." node scripts/verify-doctor.mjs --list

# Verify a doctor by registration number or email
DATABASE_URL="postgresql://..." node scripts/verify-doctor.mjs --verify dr.smith@example.com --reg-no "MCI-48291"
```

---

## 6. Configure Production Environment Variables

Ensure the following variables are configured in Vercel:

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | Direct connection pooler string to Supabase PostgreSQL |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key |
| `RAZORPAY_KEY_ID` | Live Razorpay Key ID (`rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | Live Razorpay Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Secret configured in Razorpay Webhook settings |
| `FAST2SMS_API_KEY` | Production Fast2SMS Key |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST Token |
| `NEXT_PUBLIC_APP_URL` | `https://neurovia-care.vercel.app` |
| `ENFORCE_PLANS` | `on` (or `log` for audit mode) |

---

## 7. Recurring Data Retention Cleanup (DPDP Act 2023 / GDPR)

Schedule a recurring cron job (e.g. daily GitHub Action or Vercel Cron) to run:
```bash
DATABASE_URL="postgresql://..." node scripts/retention-job.mjs
```
This automatically purges speech transcripts older than 90 days, resolved safety alerts older than 365 days, and idempotency receipts older than 7 days.
