# Neurovia Platform Complete Autonomous Audit & Engineering Report

**Audit Executed:** November 22, 2026  
**Audited Target:** [https://neurovia-care.vercel.app](https://neurovia-care.vercel.app)  
**Repository:** [https://github.com/ambertiwary27/Neurovia](https://github.com/ambertiwary27/Neurovia)  
**Engineering Stack:** Next.js 16.4.6 (App Router), React 19, Supabase PostgreSQL with RLS, Supabase Auth & Storage, Razorpay Payments, Tailwind CSS 4, Vercel Edge/Serverless.

---

## Executive Summary

Neurovia is an assistive cognitive-care and memory preservation platform designed for individuals experiencing cognitive decline/dementia, their dedicated family caregivers, and attending neurologists. Because it processes sensitive health, behavioral, and location data, security, data autonomy, clinical non-diagnostic clarity, and system reliability are paramount.

This autonomous engineering intervention audited the full platform across 6 comprehensive phases, resolved critical vulnerabilities (P0), hardened access control and privacy mechanisms (P1), strictly validated inputs and established lifecycle controls (P2), corrected clinical and regulatory claims while enhancing text-to-speech fallbacks (Phase 4), and optimized bundle performance, SEO, and WCAG 2.2 AA accessibility (Phase 5).

---

## System Architecture & Audit Findings

### 1. Authentication & Security Boundary
- **Architecture Validation:** The browser uses Supabase Auth exclusively for token session issuance and does not query PostgreSQL tables directly. The server connects via direct PostgreSQL pooling using parameterized queries (`env.DB.prepare(sql).bind(...)`) within explicit transaction blocks (`withRuntime`).
- **PostgreSQL Row Level Security (RLS):** Verified that RLS is the true security boundary. Transactions set `request.jwt.claims` and switch to `ROLE authenticated` with a 15-second statement timeout and per-user advisory locks.
- **Doctor-Patient Access Control:** Doctor accounts previously could access clinical records immediately upon request. Phase 2 introduced a mandatory verification status (`status = 'pending'` by default) and requires verified doctor credential approval (`doctor_approved_at`) before patient data can be accessed.
- **Client Storage Privacy:** User state, active subscription tiers, and daily streaks were previously persisted indefinitely in client `localStorage`. Phase 2 introduced `clearLocalUserData()` in `lib/storage.ts` ensuring immediate sanitization upon sign-out.

### 2. Payment & Subscription Processing
- **Order & Signature Verification:** Migrated client-controlled plan updates to server-authoritative orders in `app/api/subscription/create-order/route.ts` and cryptographically secure verification in `app/api/subscription/verify/route.ts`.
- **Constant-Time HMAC:** Razorpay payment verification uses `crypto.timingSafeEqual` with matched buffer lengths, preventing timing side-channel attacks.
- **Tier Boundary Enforcement:** Defined in `lib/pricing.ts` and `lib/server/entitlements.ts`. Unsubscribed users (`tier=none`) have features gated with visual lock indicators; Normal tier (₹1 token fee) unlocks core games, 5 memories, and manual SOS; Lite tier (₹2) adds adaptive progression, geofencing, and multi-caregiver links; Pro tier (₹3) unlocks doctor collaboration and clinical trend insights.

### 3. Rate Limiting & Input Validation
- **Rate Limiting:** Created `lib/server/rate-limit.ts` using `@upstash/ratelimit` / `@upstash/redis` with in-memory sliding window fallback. Auth routes enforce strict IP and account limits with exponential backoff; SOS routes fail-open for physical patient safety; payments and exports fail-closed.
- **Strict Validation:** Centralized in `lib/validation.ts`. Every input is strictly validated against Zod schemas rejecting unknown fields (`strict()`) without coercion or silent truncation. Supports all 9 localized languages (`en`, `hi`, `as`, `bn`, `kha`, `mni`, `nag`, `ta`, `mr`).

### 4. Data Privacy, Minimization & Lifecycle (DPDP Act 2023 / GDPR)
- **Right to Erasure:** Created `app/api/account/delete/route.ts` requiring re-authentication within 30 minutes and explicit confirmation string `DELETE_MY_ACCOUNT`. Purges all patient cognitive, behavioral, and personal records while anonymizing payment receipts (`user_id = NULL`) for statutory tax compliance.
- **Right to Portability:** Created `app/api/account/export/route.ts` producing machine-readable JSON exports of all personal and activity data with write-only secrets redacted.
- **Automated Retention:** Created `scripts/retention-job.mjs` to purge transcripts older than 90 days, safety alerts older than 365 days, and idempotency receipts older than 7 days.

### 5. Content, Clinical Claims & Accessibility
- **Non-Diagnostic Clarity:** Replaced ambiguous clinical claims with clear supportive language: *"Neurovia is a supportive cognitive wellness tool. It does not diagnose, treat, or replace professional clinical care."*
- **Regulatory Transparency:** Removed unsupported PCI-DSS / RBI tokenization claims; accurately stated: *"Payments are processed by Razorpay. Neurovia never sees or stores your card details."*
- **Feature Renaming:** Renamed clinical features: "Clinical CDR Risk Engine" $\rightarrow$ "Cognitive Trend Insights", "TreeSHAP Explainable AI" $\rightarrow$ "Explainable trend factors", "Clinical PDF Reports" $\rightarrow$ "Doctor-ready PDF summary".
- **TTS Graceful Fallback:** Updated `voice/speech/SpeechSynthesizer.ts` to silently resolve when speech synthesis is unsupported in the client browser, preventing UI crashes and maintaining clear text displays.

---

## Autonomous Verification Metrics

| Verification Category | Status | Details |
| :--- | :---: | :--- |
| **Unit & Integration Tests** | **PASS** | **98 / 98 tests passing** (`npm test`) |
| **TypeScript Typecheck** | **PASS** | **0 errors** (`tsc --noEmit`) |
| **Next.js Production Build** | **PASS** | **20 / 20 static pages & dynamic endpoints compiled** (`next build`) |
| **Dependency Audit** | **PASS** | `brace-expansion` DoS vulnerabilities patched (`npm audit fix`) |
| **Secret Scanning** | **PASS** | Zero hardcoded API keys, private keys, or passwords in source code |
