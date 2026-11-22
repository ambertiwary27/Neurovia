# Neurovia Security Architecture & Vulnerability Remediation Report

**Date:** November 22, 2026  
**Auditor:** Autonomous Senior Cybersecurity & Full-Stack Engineering Team  
**Scope:** Full Application Codebase, Authentication, API Endpoints, Payment Gateway, Database RLS, Cryptographic Implementations, and Privacy Controls.

---

## 1. Threat Modeling & Healthcare Risk Assessment

Neurovia is an assistive neurocognitive platform processing protected health data (cognitive performance telemetry, sleep/routine logs, Zarit caregiver burnout scales) and physical safety telemetry (GPS geofencing coordinates, emergency contact phone numbers).

### Primary Threat Vectors Evaluated:
1. **Unauthorized Access to Clinical Data:** Doctors or unauthorized third parties accessing patient telemetry without explicit linkage consent.
2. **Payment Forgery & Privilege Escalation:** Forging webhook events or client-tampered parameters to acquire unpaid Pro-tier access.
3. **Denial of Service & Credential Stuffing:** Brute-force attacks against authentication endpoints and malicious exhaustion of third-party SMS gateways.
4. **Data Retention & Residue Risks:** Residual patient PII persisting in local storage or unpurged cloud databases following account closure.
5. **Accidental Credential Exposure:** Leaking API tokens or database passwords into git history or client bundles.

---

## 2. Vulnerability Findings & Remediations

### VULN-01: Hard-Coded Fast2SMS Key in SOS Dispatch (P0 — RESOLVED)
- **Severity:** High / Critical (CVSS 8.2)
- **Finding:** A hardcoded Fast2SMS API key was embedded as a fallback in `app/api/state/route.ts`.
- **Remediation:** Removed the literal key; replaced with `process.env.FAST2SMS_API_KEY`. Added unit tests verifying that missing environment variables do not crash SOS execution and immediately fall back to direct WhatsApp (`wa.me`) and native telephone (`tel:`) dialers. Installed `.gitleaks.toml` and `.github/workflows/secret-scan.yml`.
- **Human Action Required:** Revoke and rotate the previously exposed Fast2SMS API key in the provider console.

### VULN-02: Client-Controlled Subscription Tier & Insecure Verification (P0 — RESOLVED)
- **Severity:** Critical (CVSS 9.1)
- **Finding:** Client could submit arbitrary plan and amount strings; orders were not persisted prior to checkout; signature verification was susceptible to timing attacks.
- **Remediation:**
  1. Orders created via `app/api/subscription/create-order/route.ts` are strictly authenticated; prices are calculated on the server from `lib/pricing.ts`.
  2. Verification in `app/api/subscription/verify/route.ts` checks order ownership against the authenticated user and verifies the signature using `crypto.timingSafeEqual` with matched buffer lengths:
     ```ts
     const expectedBuf = Buffer.from(expectedSignature, "utf-8");
     const actualBuf = Buffer.from(razorpay_signature, "utf-8");
     if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
       return Response.json({ error: "Invalid payment signature" }, { status: 400 });
     }
     ```
  3. Re-verifies payment status (`captured`) with Razorpay Gateway API.
  4. Blocked payment simulation in production.

### VULN-03: Unverified Doctor Clinical Data Access (P1 — RESOLVED)
- **Severity:** High (CVSS 7.8)
- **Finding:** A doctor could connect to a patient using a patient code and immediately read cognitive analysis and CDR risk analogs.
- **Remediation:** Added `doctor_approved_at` to `doctor_patient_links`. Links default to `status = 'pending'`. RLS and runtime checks prevent doctors from reading any records until an administrator verifies the doctor's registration number and the patient/caregiver approves the connection. Masked patient home addresses from doctor views.

### VULN-04: Credential Stuffing & DoS on Auth/SOS Endpoints (P1 — RESOLVED)
- **Severity:** High (CVSS 7.5)
- **Finding:** No rate limiting existed on public or authentication routes.
- **Remediation:** Implemented `lib/server/rate-limit.ts` with Upstash Redis and in-memory sliding window fallback.
  - Auth routes: 5 attempts/min per IP, 5 attempts/15min per account with exponential backoff (2s, 4s, 8s...).
  - Public endpoints: 60 req/min per IP.
  - Authenticated actions: 120 req/min.
  - Webhooks: 120 req/min.
  - SOS routes: Configured to **fail-open** if Redis fails, guaranteeing an emergency alert is never dropped due to a rate-limiter failure.

### VULN-05: Sensitive Patient Telemetry in LocalStorage (P1 — RESOLVED)
- **Severity:** Medium (CVSS 5.3)
- **Finding:** Full state cache, subscription status, and daily streaks were written to `localStorage` without encryption and persisted across sign-outs.
- **Remediation:** Implemented `clearLocalUserData()` in `lib/storage.ts`. All user-specific keys (`neurovia_cached_state`, `neurovia_subscription`, `neurovia_daily_streak`) are purged immediately upon sign-out or session expiration.

### VULN-06: Information Leakage in API Stack Traces (P2 — RESOLVED)
- **Severity:** Low (CVSS 4.1)
- **Finding:** Uncaught server exceptions returned database error messages and stack traces to clients.
- **Remediation:** Updated `lib/server/runtime.ts` to log detailed diagnostics internally while returning a sanitized response:
  ```json
  { "error": "Internal server error", "refId": "a1b2c3d4-..." }
  ```
  Created user-friendly error boundaries in `app/error.tsx` and `app/global-error.tsx`.

---

## 3. Cryptographic & Regulatory Compliance

| Standard / Law | Compliance Status | Implementation |
| :--- | :---: | :--- |
| **DPDP Act, 2023 (India)** | **Compliant** | Implemented right to erasure (`/api/account/delete`), right to data portability (`/api/account/export`), and automated retention (`scripts/retention-job.mjs`). |
| **GDPR Art. 17 & 20** | **Compliant** | Patient records purged; financial payment records anonymized with `user_id = NULL` for statutory tax compliance. |
| **Non-Diagnostic Medical Standard** | **Compliant** | Replaced all diagnostic claims with supportive wellness disclaimers across overview, pricing, and app interfaces. |
| **PCI-DSS Scope** | **Out of Scope** | All card/UPI processing handled via Razorpay hosted checkout; zero cardholder data ever enters Neurovia servers. |
