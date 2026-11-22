# Neurovia Route & Endpoint Inventory

**Generated Date:** November 22, 2026  
**Framework:** Next.js 16.4.6 App Router

---

## 1. Application Pages (User-Facing)

| Route Path | Type | Access Level | Description |
| :--- | :---: | :---: | :--- |
| `/` | Static | Public | Neurovia landing page showcasing cognitive care features, overview, and pricing previews. |
| `/overview` | Static | Public | Comprehensive platform overview, AI architecture, and language coverage. Includes collapsible section for clinicians. |
| `/pricing` | Static | Public | Tiered pricing matrix (Normal ₹1, Lite ₹2, Pro ₹3), billing switch, and Razorpay checkout triggers. |
| `/auth` | Static | Public | Unified sign-in and sign-up form with password visibility toggles and role selection (Patient/Caregiver or Doctor). |
| `/dashboard` | Dynamic | Authenticated | Main care dashboard. Houses cognitive games, memory vault, reminders, care team, geofence, and clinical analysis. Protected by `proxy.ts` middleware. |
| `/privacy` | Static | Public | Privacy policy detailing data minimization, consent, rights to erasure/export (DPDP Act 2023 / GDPR). |
| `/terms` | Static | Public | Terms of service detailing acceptable use, non-diagnostic boundaries, and caregiver authority. |
| `/refund` | Static | Public | Cancellation and refund policy detailing 7-day refund window and token access fee terms. |
| `/contact` | Static | Public | Support channels, clinician inquiries, and emergency notices. |
| `/_not-found` | Static | Public | Custom accessible 404 page in warm beige/charcoal palette. |
| `/robots.txt` | Static | Public | Search engine indexing rules (disallows `/dashboard`, `/auth`, `/api/`). |
| `/sitemap.xml` | Static | Public | XML sitemap containing public landing, pricing, overview, and legal routes. |
| `/manifest.webmanifest`| Static | Public | Progressive Web App (PWA) manifest. |

---

## 2. API Endpoints (Serverless Route Handlers)

| Endpoint Path | Method | Auth Required | Rate Limit | Description |
| :--- | :---: | :---: | :---: | :--- |
| `/api/auth/login` | POST | No | Strict (5/min IP + Account Backoff) | Authenticates user via Supabase Auth. Sets session cookies. |
| `/api/auth/signup` | POST | No | Strict (5/min IP) | Registers new user account with role. |
| `/api/auth/reset-password` | POST | No | Strict (5/min IP) | Sends password reset email. |
| `/api/state` | POST / GET | Yes (Bearer) | Standard (120/min) | Central state manager. Handles game sessions, reminders, patient details, safety zones, doctor links, and SOS alerts. Requires `Idempotency-Key` on writes. |
| `/api/subscription/create-order` | POST | Yes (Bearer) | Strict (20/min) | Creates a verified Razorpay order with server-calculated price and persists order to database. |
| `/api/subscription/verify` | POST | Yes (Bearer) | Strict (20/min) | Verifies Razorpay payment signature using timingSafeEqual, verifies gateway capture status, activates subscription. |
| `/api/subscription/webhook` | POST | Webhook Signature | 120/min (100KB payload limit) | Handles asynchronous Razorpay webhook events (`payment.captured`, `payment.failed`, `refund.processed`). |
| `/api/subscription/status` | GET | Yes (Bearer) | Standard (120/min) | Returns user's active plan tier, billing period, and feature entitlements. |
| `/api/account/export` | GET | Yes (Bearer) | Strict (10/min) | Exports comprehensive JSON archive of user profile, patient details, reminders, and activity history (DPDP/GDPR). |
| `/api/account/delete` | POST | Yes (Bearer) | Strict (5/min) | Permanently erases all patient cognitive and personal records while anonymizing payment receipts (`user_id = NULL`). Requires confirmation. |
| `/api/assistant` | POST | Yes (Bearer) | Standard (120/min) | RAG-assisted clinical companion. Provides conversational memory support and navigation commands. |
| `/api/media` | POST / GET | Yes (Bearer) | Standard (60/min) | Authenticated media upload and retrieval handler with Storage RLS enforcement. |
| `/api/cognitive-analysis` | POST / GET | Yes (Bearer) | Standard (60/min) | Computes cognitive feature baseline, CDR analog risk progression, and explainable trend attributions. Sanitized for non-Pro tiers. |

---

## 3. Middleware & Security Interceptors

- `proxy.ts`: Intercepts `/dashboard/*` navigations. Verifies session presence and redirects unauthenticated requests to `/auth?next=...`.
- `lib/server/runtime.ts` (`withRuntime`):
  - Validates `Authorization: Bearer <token>` via Supabase Auth `getUser()`.
  - Verifies user email confirmation.
  - Verifies active session presence in `auth.sessions`.
  - Initiates PostgreSQL transaction with `ROLE authenticated` and `request.jwt.claims`.
  - Applies 15-second statement timeout and per-user advisory locks.
  - Enforces `Idempotency-Key` on all mutating requests (except `/api/assistant`).
  - Catches all uncaught exceptions, logs internally with UUID, and returns safe sanitized errors with reference codes.
