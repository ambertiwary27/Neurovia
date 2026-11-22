# NEUROVIA — MANUAL HUMAN ACTIONS & OPERATIONS TRACKER

This document tracks all operational, infrastructure, legal, and third-party configuration steps that require direct human involvement.

---

## 1. Secrets & Credentials Rotation (Immediate Action)

- [ ] **Fast2SMS API Key Rotation**:
  - **Issue**: A previously hardcoded Fast2SMS API key was detected and completely removed from `app/api/state/route.ts`.
  - **Action Required**: Log in to [Fast2SMS Console](https://www.fast2sms.com/), invalidate/revoke the old API key, generate a new one, and update `FAST2SMS_API_KEY` in Vercel / production environment settings.
- [ ] **Razorpay Webhook Secret**:
  - **Action Required**: Configure a webhook secret in the [Razorpay Dashboard](https://dashboard.razorpay.com/) pointing to `https://neurovia-care.vercel.app/api/subscription/webhook` for events: `payment.captured`, `payment.failed`, `refund.processed`. Add the generated secret as `RAZORPAY_WEBHOOK_SECRET` in Vercel environment variables.

---

## 2. Production Database Migrations

- [ ] **Apply Migration `20261122000000_payments_subscriptions.sql`**:
  - Run against your Supabase production database via Supabase Dashboard SQL Editor or Supabase CLI:
    ```bash
    supabase db push
    ```
    This creates the `payments` and `subscriptions` tables with Row Level Security (RLS) policies.

---

## 3. Environment Variables to Configure in Vercel

| Variable Name | Environment | Required For |
| :--- | :--- | :--- |
| `FAST2SMS_API_KEY` | Production & Preview | Automated Emergency SMS alerts |
| `RAZORPAY_KEY_ID` | Production | Live checkout tokenization |
| `RAZORPAY_KEY_SECRET` | Production | Server-side signature verification & captured payment checking |
| `RAZORPAY_WEBHOOK_SECRET` | Production | Authenticating gateway event webhooks |
| `ALLOW_PAYMENT_SIMULATION` | Staging / Dev only (`false` in Prod) | Sandbox simulation guard |
| `ENFORCE_PLANS` | Production (`log` or `on`) | Plan tier enforcement |
| `UPSTASH_REDIS_REST_URL` | Production | Distributed sliding-window rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Distributed sliding-window rate limiting |

---

## 4. Legal & Compliance Review

- [ ] **Healthcare Disclaimer**: Have medical and legal counsel review the supportive non-diagnostic care statements across pricing, landing, and report summary pages.
- [ ] **Terms and Privacy Policy**: Formal legal sign-off on user consent, emergency fallback terms, and data retention windows.
