# Neurovia Baseline Feature & Route Inventory

**Date:** November 23, 2026  
**Scope:** Full repository audit of `app/**`, `components/**`, and `lib/pricing.ts` prior to public website refresh (`design/public-site`).

---

## 1. Application Routes & Public Pages

| Route Path | Type | Current Purpose | Status |
| :--- | :---: | :--- | :---: |
| `/` | Page | Previously rendered `NeuroviaApp` (full 7,000-line client app). To be moved to dedicated marketing server component. | Active |
| `/overview` | Page | "How it works" & comprehensive AI architecture walkthrough, clinical telemetry disclosure, and Northeast regional language coverage. | Active |
| `/pricing` | Page | Tiered pricing matrix (Normal ₹1 token access fee, Lite ₹2/mo or ₹4/yr, Pro ₹3/mo or ₹6/yr), comparison table, FAQ, Razorpay modal trigger. | Active |
| `/auth` | Page | Authentication portal (Sign In, Sign Up with Patient/Caregiver vs Doctor toggle, password reset trigger, password visibility toggle). | Active |
| `/dashboard` | Page | Authenticated care workspace for Patients, Caregivers, and Doctors. Protected by `proxy.ts` middleware and server session check. | Active |
| `/privacy` | Page | Privacy policy detailing data minimization, right to erasure, right to portability (DPDP Act 2023 / GDPR). | Active |
| `/terms` | Page | Terms of service detailing non-diagnostic assistive boundaries and caregiver authority. | Active |
| `/refund` / `/refund-policy` | Page | Cancellation and refund terms, 7-day refund window, token verification fee explanation. | Active |
| `/contact` | Page | Customer support desk, clinician onboarding inquiry, data protection officer contact channels. | Active |
| `/_not-found` | Page | Accessible 404 page with return home / dashboard navigation. | Active |
| `/robots.txt` | Metadata | Crawl rules (disallowing `/dashboard`, `/auth`, `/api/`). | Active |
| `/sitemap.xml` | Metadata | XML sitemap covering public marketing and legal routes. | Active |
| `/manifest.webmanifest` | Metadata | PWA manifest for mobile installation. | Active |

---

## 2. API Endpoints & Serverless Handlers

| Endpoint Path | Method | Auth Required | Description |
| :--- | :---: | :---: | :--- |
| `/api/auth/login` | POST | No | Authenticates user with email/password; applies strict per-IP rate limit & backoff. |
| `/api/auth/signup` | POST | No | Registers user with assigned role (`patient`, `caregiver`, `doctor`). |
| `/api/auth/reset-password` | POST | No | Generates Supabase password reset email. |
| `/api/state` | POST / GET | Yes (Bearer) | Primary application state router (games, reminders, profiles, contacts, safety zones, SOS alerts). |
| `/api/subscription/create-order` | POST | Yes (Bearer) | Authenticated server-side order creation via Razorpay Orders API. |
| `/api/subscription/verify` | POST | Yes (Bearer) | Cryptographic signature verification (`timingSafeEqual`) and subscription activation. |
| `/api/subscription/webhook` | POST | Signature | Razorpay webhook verification and event dispatch (`payment.captured`, `refund.processed`). |
| `/api/subscription/status` | GET | Yes (Bearer) | Returns active plan tier, entitlement boundaries, and renewal timestamp. |
| `/api/account/export` | GET | Yes (Bearer) | Data portability export returning machine-readable JSON archive of patient history. |
| `/api/account/delete` | POST | Yes (Bearer) | Right to erasure endpoint; permanently erases patient records and anonymizes receipts. |
| `/api/assistant` | POST | Yes (Bearer) | Natural language RAG companion with Indian language support. |
| `/api/cognitive-analysis` | POST / GET | Yes (Bearer) | Calculates longitudinal feature baselines, CDR analogs, and explainable trend attributions. |
| `/api/media` | POST / GET | Yes (Bearer) | Secure authenticated media upload and retrieval with Supabase Storage RLS. |

---

## 3. Product Features & Dashboard Subsystems

### A. Patient Mode ("Today" Screen)
- **Daily Reminders:** Time-slotted prompts for hydration, medication, routine appointments with spoken voice cues.
- **Autobiographical Memory Vault:** Photo flashcards, family relationship descriptions, voice recordings of loved ones.
- **Cognitive Gym (12 Games):**
  1. *Color Recall*
  2. *Drawing Game*
  3. *Name The Picture*
  4. *Category Challenge*
  5. *Story Recall*
  6. *Describe The Scene*
  7. *Find The Way*
  8. *Music Memory*
  9. *Face & Name*
  10. *Spot The Difference*
  11. *Routine Sequencing*
  12. *Emotion Reading*
- **1-Tap Emergency SOS:** Immediate location-tagged distress alert linking to WhatsApp and phone dialers.

### B. Caregiver Mode
- **Daily Activity & Adherence Tracking:** Sleep hours, mood, meal intake, routine completion logging.
- **Safety Zones & Geofencing:** Interactive OpenStreetMap/Leaflet safe-zone radius configuration with boundary breach alerts.
- **Care Circle Coordination:** Linking patient codes to multiple family caregivers and attending clinicians.
- **Zarit Burnout Self-Assessment:** 12-item scale monitoring caregiver emotional health.

### C. Clinician / Doctor Portal
- **Longitudinal Trend Analytics:** 7-day and 30-day performance trends across 5 cognitive domains.
- **Doctor-Ready PDF Summaries:** 1-click exportable cognitive health trajectory reports.
- **Teleconsultation Rooms:** WebRTC-ready video and voice consultation coordination.
- **Licensing & Verification:** Doctor registration number verification flow (`doctor_approved_at`).

---

## 4. Pricing Plans (`lib/pricing.ts`)

| Plan Identifier | Name | Badge | Billing Options | Features & Limits |
| :--- | :--- | :--- | :--- | :--- |
| `normal` | Normal | Token Access | ₹1 / month, ₹1 / year | 3 core games, 5 autobiographical memories, manual SOS, 1 caregiver, English & Hindi. Designed for identity verification and spam prevention. |
| `lite` | Lite | Family Peace of Mind | ₹199 / month, ₹1,999 / year (Save 17%) | All 10+ adaptive cognitive games, unlimited memory vault, live GPS geofencing with boundary alerts, WhatsApp pin sharing, 9 languages, up to 3 caregivers. *(Owner Recommended Plan)*. |
| `pro` | Pro | Clinical & Telehealth | ₹599 / month, ₹5,999 / year (Save 17%) | Everything in Lite + Cognitive Trend Insights with regression slopes, explainable trend factors, 1-click doctor-ready PDF summary, doctor portal integration & video rooms, Zarit burnout tracking, unlimited clinician links. |

---

## 5. Localized Language Support
1. English (`en`) &mdash; Default
2. Hindi (`hi`) &mdash; हिंदी
3. Assamese (`as`) &mdash; অসমীয়া
4. Bengali (`bn`) &mdash; বাংলা
5. Khasi (`kha`) &mdash; Meghalaya regional
6. Meitei / Manipuri (`mni`) &mdash; মৈতৈলোন্
7. Nagamese (`nag`) &mdash; Nagaland vernacular
8. Tamil (`ta`) &mdash; தமிழ் (Validation ready)
9. Marathi (`mr`) &mdash; मराठी (Validation ready)

---

## 6. Verification Criteria for Refurbish
- [ ] Every single feature, game, reminder, and safety zone listed above must remain 100% functional.
- [ ] Logged-in dashboard routes (`/dashboard`) must continue to work without behavioral alteration.
- [ ] Public pages (`/`, `/overview`, `/pricing`, `/privacy`, `/terms`, `/refund-policy`, `/contact`, `/auth`, 404) must render as lightweight, accessible server components with zero dashboard JavaScript shipped.
