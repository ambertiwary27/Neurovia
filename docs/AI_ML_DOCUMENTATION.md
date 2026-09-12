# Neurovia AI/ML Technical Documentation

Last updated: 11 September 2026
Status: Living document—update this file whenever an AI/ML feature, model, feature column, threshold, or safety rule changes.

## 2026-09-11 — Local natural-language voice control

- Added `SmolLM2-135M-Instruct` as a free, Apache-2.0 licensed browser-side SLM for natural-language intent routing. It replaces the heavier Qwen2.5-0.5B model to improve loading reliability on phones and lower-memory devices.
- Runs quantized ONNX inference through Transformers.js in a Web Worker and is lazy-loaded only when rule/fuzzy matching cannot resolve a request.
- Receives the current role, page, allowlisted command descriptions, and accessible names of visible controls—not raw audio or persisted patient transcripts.
- Produces only validated structured intents. It cannot generate executable code or bypass existing permissions, disabled controls, API services, or authentication.
- Added generic accessible control actions for buttons, tabs, links, fields, select menus, numbered game answers, and concise section reading.
- Existing React handlers remain the single source of business logic. Voice dispatches normal UI events to those handlers.
- Destructive or safety-sensitive visible actions require a separate spoken confirmation.
- Implementation and validation details are maintained in `docs/VOICE_ACCESSIBILITY.md`.

## 1. Product foundation

Neurovia is a responsive cognitive-care web application for patients and caregivers. The existing product includes:

- Supabase email/password authentication and account recovery.
- Protected patient and caregiver views.
- Patient–caregiver linking through a private patient code.
- Upcoming/completed reminders with immediate optimistic UI updates.
- Emergency alerts delivered to the linked caregiver's notification feed.
- Ten adaptive cognitive games with 50 levels.
- Personal photos and voice memories stored as private objects.
- Family-tree records and a family-recognition game.
- English, Hindi, Assamese, Bengali, Khasi, and Manipuri UI support.
- A voice-enabled personal assistant with a private fallback mode.

Structured application records and progress are stored in Cloudflare D1. Photo and audio bytes are stored in R2. Supabase Auth verifies identity; server routes derive the patient context and enforce ownership.

## 2. AI/ML architecture

| Capability | Implementation | Runtime | Licence/cost policy |
|---|---|---|---|
| Adaptive difficulty | Random Forest classifier, 21 trees | TypeScript inference in the server and browser | scikit-learn BSD-3-Clause; no inference fee |
| Game recommendation | Contextual UCB1 multi-armed bandit | TypeScript server inference | Original implementation; no inference fee |
| Personal-memory RAG | Intent-aware relationship/name retrieval, lexical retrieval + Phi-4 Mini Instruct | Retrieval in the Worker; LLM through a configurable OpenAI-compatible endpoint | Phi-4 Mini MIT; self-hostable |
| Cognitive time series | Daily aggregation + 7-day moving average | TypeScript server aggregation and Recharts UI | Original implementation; no inference fee |

No AI output is presented as a diagnosis. Scores and recommendations are supportive indicators only.

## 3. Adaptive difficulty model

### Goal

Choose the next game level based on the individual patient's recent accuracy, pace, experience, and trend rather than one fixed score threshold.

### Features

| Feature | Meaning |
|---|---|
| `current_score` | Score from the game just completed, 0–100 |
| `recent_average` | Mean of up to five recent sessions for that game |
| `score_trend` | Recent mean minus the preceding-session mean |
| `duration_seconds` | Completion time |
| `plays` | Previous plays of this game |
| `current_level` | Level just played, 1–50 |

The classifier predicts a level change of `-1`, `0`, `+1`, or `+2`. The result is clamped to levels 1–50. The API returns the next level, confidence, direction label, explanation, and model version.

### Decision history shown in the product

After a game finishes, the patient sees the level decision immediately. The same patient-scoped decision appears in the linked caregiver view. Each entry includes the game and completion time, score, level played, next level, confidence, and a plain-language reason.

The interface deliberately uses supportive wording such as “difficulty reduced” rather than saying that a patient “failed” or “played wrong.” Historical explanations are reconstructed from stored activity sessions using the currently active `Neurovia-RF-v1` artifact. If a later release must preserve audit-perfect historical explanations across model upgrades, persist the prediction, confidence, feature snapshot, reason, and model version when the session is created.

Decision reconstruction: `lib/ml/decision-history.ts`

Patient and caregiver interface: `ModelDecisionTimeline` in `app/neurovia-app.tsx`

`Neurovia-RF-v1` is a 21-tree Random Forest trained on a deterministic bootstrap dataset. This makes the feature functional before enough consented patient sessions exist. It is not claimed to be clinically validated.

Training code: `ml/train_adaptive_difficulty.py`  
Runtime model: `lib/ml/models/adaptive-rf-v1.json`  
Inference: `lib/ml/adaptive-difficulty.ts`

Retrain with consented, de-identified data:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r ml/requirements.txt
python ml/train_adaptive_difficulty.py --input training_sessions.csv
```

The CSV must contain the six features above and `level_delta`. Before replacing the production artifact, compare accuracy by patient—not only by session—and check performance across age, language, device, and impairment groups.

## 4. Contextual-bandit game recommendation

`lib/ml/recommendation.ts` implements UCB1. Each game is an arm. A game score becomes a reward from 0 to 1. The ranking combines exploitation (mean reward), exploration (extra weight for games with fewer observations), and a small novelty bonus for games not played recently.

The dashboard displays one recommendation, its reason, and a confidence indicator. New games remain discoverable instead of the system repeatedly choosing only the highest-scoring game.

Future upgrade: persist impression, acceptance, completion, and reward events separately. This will allow LinUCB or Thompson Sampling to learn from recommendations that patients skip as well as games they complete.

## 5. Personal-memory RAG assistant

`lib/ml/rag.ts` retrieves relevant family, personal-memory, and permitted care-profile text for each question. Retrieval is patient-scoped before scoring, so one patient's context cannot enter another patient's prompt.

Relationship and person questions use intent-aware retrieval before general lexical matching. For example, “Who is my sister?” selects only family records whose relationship contains `sister`; it does not attach the patient's entire family tree or memory collection. “Who is Khushi?” selects only Khushi's record. When there is a direct structured answer, the route returns a short deterministic response without calling an LLM. If a question has no relevant match, retrieval returns no private context instead of falling back to every saved record.

The assistant route uses:

1. Supabase bearer-token verification.
2. Patient/caregiver ownership resolution.
3. Family, memory, and relevant care-profile retrieval from D1.
4. Name/relationship intent matching, followed by lexical relevance scoring when needed.
5. Top-six relevant-context selection, with no “send everything” fallback.
6. A concise deterministic answer for direct structured family questions.
7. A safety check for urgent self-harm language.
8. Phi-4 Mini Instruct through a configurable OpenAI-compatible endpoint.
9. A private retrieval-only response if the LLM endpoint is unavailable.

Care-profile fields are divided into small retrieval documents—for example `Favourite music`, `Doctor`, and `Upcoming appointment`. The assistant retrieves only fields relevant to the current question; it does not attach the complete patient profile to every prompt. Profile photos and other raw files are never sent to the language model.

| Runtime variable | Purpose |
|---|---|
| `FREE_LLM_BASE_URL` | Base URL for a self-hosted Ollama, vLLM, or compatible service |
| `FREE_LLM_MODEL` | Defaults to `microsoft/Phi-4-mini-instruct` |
| `FREE_LLM_API_KEY` | Optional host access token; keep server-side only |

The model weights are free to use under the MIT licence, but a third-party hosting provider may charge for compute. Self-hosting avoids per-request model fees but still requires hardware.

Privacy rule: never send raw photo/audio bytes to the LLM. Send only the minimum retrieved text needed for the question. Add explicit patient consent and deletion propagation before generating semantic embeddings.

## 6. Cognitive time-series dashboard

`lib/ml/time-series.ts` groups up to 500 recent activity sessions by date and calculates the daily overall mean, memory-game mean, attention/executive-game mean, session count, rolling seven-day mean, and change over the selected display period. The interface offers 7-day, 30-day and all-history views, baseline/latest markers, an accessible legend, and compact domain summaries.

The same patient-scoped longitudinal graph is rendered in both the patient and linked-caregiver dashboards. These values come only from completed Neurovia games; they are supportive progress indicators, not mood scores, clinical assessments, or a diagnosis.

The API returns up to 30 daily points. The patient and linked caregiver see the same patient-scoped series and AI decision history. A caregiver can never request an unlinked patient's data through this route. The chart and decision cards remain usable on narrow mobile screens and show a clear baseline state before data exists.

## 7. Files changed for this AI/ML release

- `app/api/state/route.ts`: model inference, recommendation, time-series response, and patient-scoped decision history.
- `app/api/assistant/route.ts`: patient-scoped intent-aware retrieval, concise family answers, and free-model endpoint.
- `app/neurovia-app.tsx`: dashboard, recommendation card, AI badge, immediate model-based level update, and patient/caregiver decision timeline.
- `app/globals.css`: responsive dashboard styles.
- `lib/ml/adaptive-difficulty.ts`: Random Forest JSON inference.
- `lib/ml/decision-history.ts`: reconstructs readable per-game level decisions from session history.
- `lib/ml/recommendation.ts`: contextual-bandit recommendation.
- `lib/ml/rag.ts`: personal-memory retrieval.
- `lib/ml/time-series.ts`: cognitive trend processing.
- `lib/ml/models/adaptive-rf-v1.json`: versioned Random Forest artifact.
- `ml/train_adaptive_difficulty.py`: reproducible training and export pipeline.
- `ml/requirements.txt`: free/open-source training dependencies.

## 8. Validation checklist for every future model

1. Record model name, exact version, source, licence, intended purpose, and prohibited purpose here.
2. Confirm commercial use is permitted and no paid API is required for core operation.
3. Document inputs, outputs, missing-data behavior, and fallbacks.
4. Train only on consented, de-identified records.
5. Split evaluation data by patient to prevent leakage.
6. Measure accuracy, calibration, latency, and subgroup performance.
7. Add readable explanations and never label output as a diagnosis.
8. Keep a rollback path to the previous model artifact.
9. Test mobile, slow-network, empty-data, and offline fallback states.
10. Review consent, retention, deletion, and caregiver access before release.

## 9. Recommended next AI/ML additions

### Highest priority

1. **Patient-level model evaluation:** macro-F1, calibration error, confusion matrix, and leave-one-patient-out validation.
2. **Recommendation feedback events:** impression, accepted, skipped, abandoned, completed, and reward. Upgrade UCB1 to LinUCB after sufficient data.
3. **Semantic retrieval:** `sentence-transformers/all-MiniLM-L6-v2` (Apache-2.0) with pgvector, filtered by patient ID before similarity search.
4. **Explainability:** SHAP summaries for caregiver-facing difficulty decisions, using plain language rather than clinical claims.
5. **Model drift monitoring:** compare weekly score, latency, failure, calibration, and feature distributions with the training baseline.

### Later research features

- Fatigue detection from within-session response-time changes.
- Personalized spaced-repetition scheduling for family photos and autobiographical memories.
- Speech-to-text with Whisper small or Distil-Whisper for multilingual voice memories.
- On-device intent classification with MiniLM, used only to adjust tone—not diagnose mood disorders.
- Conservative anomaly alerts for sustained multi-day changes, requiring caregiver review.
- Federated or local training experiments so raw patient records remain on-device.
- Counterfactual explanations such as: “Accuracy improved, but completion time increased, so the level stayed steady.”
- Clinician/research exports with explicit consent, de-identification, and audit history.

## 10. Model registry

| Version | Date | Model | Training data | Status |
|---|---|---|---|---|
| `Neurovia-RF-v1` | 2026-09-09 | RandomForestClassifier, 21 trees, depth 5 | Deterministic bootstrap v1 | Active; not clinically validated |
| `UCB1-v1` | 2026-09-09 | Contextual UCB1 policy | Live patient-scoped session rewards | Active |
| `Phi-4-mini-instruct` | 2026-09-09 | Personal-memory answer generation | Pretrained; no Neurovia fine-tuning | Optional endpoint |
| `RAG-lexical-v1` | 2026-09-09 | Lexical memory retrieval | Patient's own permitted text | Active |

## 11. Change log

### 2026-09-10 — Full navigation clearance and multilingual games

- Replaced fragile fixed-header spacing and negative margins with a shared header-height layout token, so the greeting and section headings begin below the header on desktop and mobile.
- Made the Back to home action large, translated, and sticky below the mobile header in Progress, Reminders, and Games.
- Added Nagamese as a saved patient language in both the interface and the server-side preference allowlist.
- Localized the patient homepage, dashboard section headings, reminders, activity cards, game instructions, game progress, results, next-level actions, daily streaks, and family-relationship choices across English, Hindi, Assamese, Bengali, Khasi, Meitei and Nagamese.
- Added localized names and descriptions for all ten cognitive games while retaining stable English activity IDs for model history and scoring compatibility.
- Added localized Word Scramble vocabularies with grapheme-aware scrambling for Indic scripts. Each non-English level derives five deterministic words, and the answer position continues to rotate across rounds.
- Localized My Day and Word Trail game content, not only their surrounding buttons and headings.
- Expanded Listen so it reads the current view summary in the chosen language, selects the closest installed browser voice, and uses a slower, clearer speaking rate. When a device does not provide a native Khasi, Meitei, Assamese or Nagamese voice, pronunciation depends on its closest available system voice.
- Preserved immediate adaptive-score and level updates, patient-scoped persistence, caregiver access, and all existing model behavior.

### 2026-09-10 — Home action cards and simplified header

- Removed Progress, Reminders, and Games from the fixed header so the header is reserved for identity, patient information, language, listening, privacy, and sign-out controls.
- Added large, descriptive action cards on the patient homepage for Progress, Reminders, and Games, including live summaries such as current score, task counts, and the recommended activity.
- Added focused Progress and Reminders cards to the caregiver homepage.
- Added a clear Back to home control inside each focused section.
- Increased fixed-header clearance on desktop and mobile so the greeting and page headings are never covered.
- Added a more inviting homepage surface with distinct visual accents, large touch targets, responsive stacking, and clear descriptions for elderly users.

### 2026-09-10 — Focused dashboard navigation and patient-record safeguards

- Replaced the single long dashboard with four focused views: Home, Progress, Reminders, and Games. Caregivers receive Home, Progress, and Reminders views for the linked patient.
- Added a fixed, responsive header with section navigation that remains available while scrolling.
- Redesigned completed reminders as a compact summary showing four recent items first, with an explicit View all/Show fewer control inside a bounded scroll area.
- Kept the overview focused on the current cognitive summary, memories shortcut, and emergency action instead of repeating every feature on one page.
- Made patient name, date of birth, gender, blood group, and height one-time fields. Existing values are disabled in the interface and protected by server-side conditional updates; direct requests cannot overwrite them.
- Kept weight, appointments, contacts, care notes, preferences, and other changeable care information editable.
- Preserved optimistic reminder completion and existing patient/caregiver data scoping.

### 2026-09-10 — Patient information and care-context drawer

- Added a three-line menu that opens a full-height, scrollable patient-information drawer.
- Added four focused areas: profile, health and appointments, caregiver and emergency, and preferences and privacy.
- Kept the Supabase account name read-only while allowing other patient details to be updated.
- Added profile photo upload, replacement, removal, private R2 storage, and authenticated retrieval.
- Added date of birth with calculated age, gender, height, weight, blood group, preferred language, and address.
- Added doctor, clinic, last/upcoming appointment, medicines, allergies, medical conditions, and accessibility needs.
- Added caretaker and secondary emergency contacts, direct phone actions, and emergency instructions.
- Added favourite activities, food, music, daily routine, comfort notes, distress triggers, caregiver notes, and “How to help me.”
- Added consent visibility, last-updated information, and patient-data download.
- Added the `patient_details` D1 table in `drizzle/0006_patient_profile_details.sql`; every read and write remains scoped to the patient or their connected caregiver.
- Added relevant care-profile text to intent-aware RAG retrieval without sending the entire profile or raw files to the LLM.
- Added responsive mobile behavior with large controls, two-column mobile tabs, independent drawer scrolling, and a persistent save button.

### 2026-09-09 — Explainable progress and focused assistant answers

- Added intent-aware person and relationship retrieval.
- Removed the behavior that used every saved record when retrieval found no match.
- Added concise direct answers for structured family questions.
- Added an immediate AI decision-history panel for patients.
- Added the same linked-patient decision history to the caregiver dashboard.
- Added score, level change, confidence, model version, and plain-language reasoning.
- Added automated regression tests for focused sister answers, no-match privacy, and decision explanations.
