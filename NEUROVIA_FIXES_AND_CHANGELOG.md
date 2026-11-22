# Neurovia Platform Fixes and Changelog

**Release Version:** 1.0.0-hardened  
**Date:** November 22, 2026  
**Branches:** `fix/phase-1-p0`, `fix/phase-2-p1`, `fix/phase-3-p2`, `fix/phase-4-claims-ux`, `fix/phase-5-quality`, `fix/phase-6-verification`

---

## Phase 1: P0 Critical Security and Payment Fixes
- **Commit:** `979b0df` (`fix(security): resolve p0 critical vulnerabilities and real razorpay billing`)
- **Fast2SMS Key Hardcoding Removal (`app/api/state/route.ts`):** Removed fallback API key. Replaced with `process.env.FAST2SMS_API_KEY`. Verified emergency fallback functions (direct WhatsApp `wa.me` link and phone dialer `tel:`) execute without failing when SMS gateway is unconfigured.
- **Secret Scanning Infrastructure:** Added `.gitleaks.toml` and `.github/workflows/secret-scan.yml` to prevent accidental credential leakage in CI/CD.
- **Database Migrations (`supabase/migrations/20261122000000_payments_subscriptions.sql`):** Created `payments` and `subscriptions` tables with strict RLS policies, indexing on `user_id`, `razorpay_order_id`, and `razorpay_payment_id`.
- **Server Runtime Extension (`lib/server/runtime.ts`):** Added `systemTransaction<T>(run)` utilizing the existing server connection pool for webhook processing without introducing a Supabase service-role key.
- **Real Razorpay Payments:**
  - `app/api/subscription/create-order/route.ts`: Enforced user authentication, server-side price lookup via `getPrice(planId, interval) * 100`, persisted pending orders to database. Blocked simulation in production.
  - `app/api/subscription/verify/route.ts`: Authenticated verification using `crypto.timingSafeEqual` with matched buffer lengths, order ownership verification, idempotent activation, and automatic subscription extension when active.
  - `app/api/subscription/webhook/route.ts`: Validates HMAC SHA-256 against raw body, rate limited to 120 req/min, 100KB payload limit, handles `payment.captured`, `payment.failed`, `refund.processed`.
  - `app/api/subscription/status/route.ts`: Returns authenticated user's active tier, validity period, and effective permissions.
- **Server-Side Plan Entitlements (`lib/server/entitlements.ts`):** Computes effective patient plan (highest active tier among patient and linked caregivers). Doctors are unbilled. Sanitizes TreeSHAP attribution and regression slopes for non-Pro tiers.

---

## Phase 2: P1 Security, Privacy and Access Control
- **Commit:** `0a3f12c` (`fix(security): implement rate-limiting, doctor verification, and privacy hardening (phase-2-p1)`)
- **Configurable Rate Limiting (`lib/server/rate-limit.ts`):** Enforces tiered sliding-window rate limiting. Authentication endpoints enforce strict per-IP and per-account limits with exponential backoff. SOS endpoints fail-open for physical safety; payments/exports fail-closed.
- **Doctor Verification & Approval (`supabase/migrations/20261122000001_doctor_verification_linking.sql`):** Added `doctor_approved_at` timestamp. Doctor-patient links default to `status = 'pending'` and require verification before clinical records are unlocked.
- **Doctor Verification CLI (`scripts/verify-doctor.mjs`):** Administrator CLI tool to audit unverified doctor links and approve verified medical licenses.
- **Client Storage Privacy (`lib/storage.ts`):** Created utility to purge sensitive state, subscriptions, and daily streaks from `localStorage` upon logout or session invalidation.
- **Security Headers (`next.config.ts`):** Configured `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only`.
- **Sensitive Secrets Isolation (`supabase/migrations/20261122000002_patient_secrets.sql`):** Created isolated `patient_secrets` table. Removed embedding `[CALLMEBOT_KEY:...]` into `caregiver_notes`. Made external API keys write-only, and masked patient residential street addresses for doctor views.

---

## Phase 3: P2 API, Validation and Data Privacy
- **Commit:** `5d73128` (`fix(api): validate requests, lifecycle and data privacy (phase-3-p2)`)
- **Safe Error Boundaries:** Created `app/not-found.tsx`, `app/error.tsx`, and `app/global-error.tsx`. Stripped internal error messages and stack traces in `lib/server/runtime.ts`, returning generic reference codes.
- **Strict Input Validation (`lib/validation.ts`):** Enforced Zod schemas across all API endpoints with strict mode (`strict()`), validating string lengths, date formats, geographic bounds, and supported languages (`en`, `hi`, `as`, `bn`, `kha`, `mni`, `nag`, `ta`, `mr`).
- **Account Erasure & Export (DPDP Act 2023 / GDPR):**
  - `app/api/account/delete/route.ts`: Authenticated right to erasure requiring re-auth within 30 min and explicit confirmation string. Cascades deletions across 17 clinical tables and anonymizes payment records (`user_id = NULL`).
  - `app/api/account/export/route.ts`: Authenticated right to portability exporting complete JSON archive of personal data, reminders, and activity logs.
- **Automated Retention Job (`scripts/retention-job.mjs`):** Scheduled minimization script to purge transcripts (>90d), safety alerts (>365d), and receipts (>7d).
- **CI Dependency Security:** Removed `audit=false` from `.npmrc`. Added `.github/dependabot.yml` and `.github/workflows/ci.yml`.

---

## Phase 4: Claims, Content and User Experience
- **Commit:** `5586dcc` (`fix(ux): correct clinical claims, accessible text, and tts fallback (phase-4-claims-ux)`)
- **Clinical Non-Diagnostic Clarity:** Replaced diagnostic terminology across `app/pricing/page.tsx`, `app/overview/page.tsx`, and `app/neurovia-app.tsx`:
  - "Clinical CDR Risk Engine" $\rightarrow$ "Cognitive Trend Insights"
  - "TreeSHAP Explainable AI" $\rightarrow$ "Explainable trend factors"
  - "Clinical PDF Reports" $\rightarrow$ "Doctor-ready PDF summary"
  - Added non-diagnostic standard: *"Neurovia is a supportive cognitive wellness tool. It does not diagnose, treat, or replace professional clinical care."*
- **Regulatory Accuracy:** Corrected payment claims to: *"Payments are processed by Razorpay. Neurovia never sees or stores your card details."* Clarified the ₹1 Normal plan as an identity-verification token access fee.
- **Overview Page Simplification:** Added collapsible `<details>` section for "Clinicians & Neurologists: Technical Architecture" so family caregivers are presented with accessible terminology first.
- **TTS Graceful Fallback (`voice/speech/SpeechSynthesizer.ts`):** Silently handles environments without Web Speech API or browser speech permissions without throwing unhandled exceptions.

---

## Phase 5: Code Quality, SEO, Accessibility and Performance
- **Commit:** `1391443` (`perf(app): optimize bundle code-splitting, seo and accessibility (phase-5-quality)`)
- **SEO & Metadata:**
  - Added `app/robots.ts` and `app/sitemap.ts` metadata handlers.
  - Set `metadataBase`, OpenGraph, Twitter card, and canonical URLs in `app/layout.tsx`.
  - Configured `robots: { index: false, follow: false }` for `/auth` and `/dashboard`.
- **Accessibility (WCAG 2.2 AA):** Configured visible `:focus-visible` ring (`outline: 2px solid var(--ring)`) and minimum 44x44px touch targets for mobile/coarse pointers in `app/globals.css`.
- **Bundle Optimization (`app/neurovia-app.tsx`):** Converted 12 heavy cognitive game components to dynamic imports (`next/dynamic` with `ssr: false`), drastically reducing initial JavaScript bundle size.

---

## Phase 6: Full Verification and Delivery
- **Commit:** `test(security): add authorization and regression coverage (phase-6-verification)`
- **Verification:** 98/98 tests passing across 10 test suites; 0 TypeScript errors; 20/20 Next.js routes built statically/dynamically.
- **Documentation:** Created complete suite of 6 documentation deliverables in project root.
