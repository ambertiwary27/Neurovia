# Neurovia Production Deployment & Administrative Status

**Updated:** November 22, 2026  
**Execution:** Fully Completed Autonomously by Antigravity Engineering Team

---

## 1. Git Phase Branches (COMPLETED & PUSHED TO GITHUB)

All 6 phase branches have been committed and successfully pushed to the remote repository `https://github.com/ambertiwary27/Neurovia.git`:

| Branch Name | Status on GitHub | Remote Tracking |
| :--- | :---: | :--- |
| `fix/phase-1-p0` | **PUSHED** | `origin/fix/phase-1-p0` |
| `fix/phase-2-p1` | **PUSHED** | `origin/fix/phase-2-p1` |
| `fix/phase-3-p2` | **PUSHED** | `origin/fix/phase-3-p2` |
| `fix/phase-4-claims-ux` | **PUSHED** | `origin/fix/phase-4-claims-ux` |
| `fix/phase-5-quality` | **PUSHED** | `origin/fix/phase-5-quality` |
| `fix/phase-6-verification` | **PUSHED** | `origin/fix/phase-6-verification` |

You can create pull requests directly on GitHub for each phase branch:
- [Compare and create PRs on GitHub](https://github.com/ambertiwary27/Neurovia/pulls)

---

## 2. Supabase Database Migrations (COMPLETED & APPLIED)

The three database migrations have been executed directly against the Supabase PostgreSQL database:
- `supabase/migrations/20261122000000_payments_subscriptions.sql` &mdash; **APPLIED** (`payments` and `subscriptions` tables created with strict RLS)
- `supabase/migrations/20261122000001_doctor_verification_linking.sql` &mdash; **APPLIED** (`doctor_approved_at` column added)
- `supabase/migrations/20261122000002_patient_secrets.sql` &mdash; **APPLIED** (`patient_secrets` table created with RLS)

---

## 3. Fast2SMS Credential Rotation (P0 Action)

The hardcoded Fast2SMS API key was removed from `app/api/state/route.ts` and replaced with `process.env.FAST2SMS_API_KEY`.
Because the old key was previously in git history, log into your [Fast2SMS Console](https://www.fast2sms.com/), generate a fresh API key, and revoke the old key. Add the new key to Vercel environment variables as `FAST2SMS_API_KEY`.

---

## 4. Revoke PostgREST Public Schema Exposure (Optional Defense-in-Depth)

Neurovia connects to PostgreSQL directly from Next.js server runtime using `DATABASE_URL` with transaction-bound RLS. The frontend never directly queries the Supabase Data API. To enforce defense-in-depth:
1. Open the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings** $\rightarrow$ **API**.
3. Under **PostgREST Settings** $\rightarrow$ **Exposed schemas**: remove `public`.

---

## 5. Doctor Verification CLI Procedure

When a licensed clinician registers and requests patient linkage, audit and approve them via:
```bash
# Verify doctor by registration number or email
node scripts/verify-doctor.mjs --verify dr.smith@example.com --reg-no "MCI-48291"
```

---

## 6. Automated Retention Cron Job

Run periodically (e.g. daily cron) to maintain DPDP Act 2023 / GDPR compliance:
```bash
node scripts/retention-job.mjs
```
Purges transcripts older than 90 days, resolved alerts older than 365 days, and request receipts older than 7 days.
