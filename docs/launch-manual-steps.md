# Neurovia Production Launch Manual Action Items

**Target Audience:** Repository Owner / Lead Administrator  
**Date:** November 23, 2026  
**Status:** Required Owner Actions (Do not perform autonomously in code)

---

## 1. Environment Secrets & API Credentials

### A. Razorpay Webhook Secret
- **Action:** Set `RAZORPAY_WEBHOOK_SECRET` in Vercel Environment Variables.
- **Location:** Vercel Dashboard → Project Settings → Environment Variables.
- **Details:** Go to Razorpay Dashboard → Settings → Webhooks, add endpoint `https://neurovia-care.vercel.app/api/subscription/webhook`, select events `payment.captured` and `refund.processed`, and copy the secret into Vercel.

### B. Upstash Redis (Distributed Rate Limiting)
- **Action:** Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- **Reason:** Without Upstash Redis configured, the rate limiter falls back to in-memory sliding windows. Because Vercel serverless functions are ephemeral and horizontally auto-scaled, in-memory rate limiting does not share state across lambdas. Upstash Redis provides persistent, sub-millisecond distributed protection against brute force and credential stuffing.

### C. Separate Environment Keys (Preview & Development vs Production)
- **Action:** Use Razorpay **test mode** keys (`rzp_test_...`) for Preview and Development environments in Vercel, and Razorpay **live mode** keys (`rzp_live_...`) only for Production.

---

## 2. Supabase Auth Security Policies

### A. Leaked Password Protection
- **Action:** In the Supabase Dashboard, navigate to **Authentication → Attack Protection**.
- **Setting:** Toggle on **"Prevent use of leaked passwords"** (HaveIBeenPwned API integration).
- **Reason:** Automatically blocks users from choosing known compromised passwords during sign-up and password reset.

### B. SMS MFA Phone Confirmation
- **Action:** In Supabase Authentication settings, ensure phone numbers are verified via SMS OTP prior to factor registration.

---

## 3. Business & Legal Review

### A. Normal Plan Price Confirmation
- **Status:** Currently configured at ₹1 (introductory token verification and spam deterrent fee).
- **Owner Decision:** Confirm if Normal plan remains ₹1 or transitions to ₹0 free tier.

### B. Custom Domain Configuration
- **Action:** Add your primary production domain (e.g. `neurovia.care` or `neurovia.in`) in Vercel and update DNS records (`CNAME` / `A` record).
- **Post-Setup:** Update `NEXT_PUBLIC_APP_URL` to match the custom domain.

### C. Legal Counsel Review
- **Action:** Review `app/(marketing)/privacy/page.tsx` and `app/(marketing)/terms/page.tsx` with qualified legal counsel in jurisdictions where clinical telemetry and subscriptions are operated.
