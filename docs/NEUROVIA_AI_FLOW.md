# NEUROVIA – Complete Cognitive AI Architecture & System Flow

```mermaid
flowchart TD
    subgraph DataSources["1. Multi-Modal Data Sources"]
        G[11 Interactive Games<br/>Touch, Voice, Canvas, Maze] -->|Raw Telemetry| GE[Game Events API]
        A[Caregiver Daily Logs<br/>Sleep, Meds, Physical, ADL] -->|Daily Log API| AE[Activity Logs API]
        R[Reference Cohort / Clinical Dataset<br/>Configurable Schema] -->|Offline Training| MT[Model Training Pipeline]
    end

    subgraph Analytics["2. Normalization & Baselines"]
        GE -->|Accuracy, RT, Errors| Norm[gameAnalyticsService.ts<br/>Normalized Domain Scores 0-100]
        Norm -->|Running Calibration| Base[patient_cognitive_baselines<br/>Memory, Attention, Speed Baselines]
        AE -->|Validation & Scoring| Act[activityService.ts<br/>Longitudinal Trends & Adherence]
    end

    subgraph FeatureEngineering["3. Longitudinal Feature Engineering"]
        Norm --> FE[features.ts<br/>18-Dimensional Patient Vector]
        Base --> FE
        Act --> FE
        FE -->|7d/30d Averages, Slopes, Deviations| Gating{Data Sufficiency Gate<br/>>=3 Games & >=3 Logs?}
    end

    subgraph MLEngine["4. Machine Learning & Explainability"]
        Gating -->|No| Insuff[Gated State<br/>Progress Meters & Collection Advice]
        Gating -->|Yes| RF[cognitive-analysis.ts<br/>Calibrated Random Forest Ensemble]
        RF -->|Continuous Score 0.00-1.00| Score[Risk Categorization<br/>Low / Moderate / High]
        Score --> SHAP[explainability.ts<br/>TreeSHAP Factor Attributions]
        SHAP --> Narr[Deterministic Narratives<br/>Non-Causal Explanation Generation]
    end

    subgraph Presentation["5. Caregiver & Clinical Dashboards"]
        Score --> UI[CognitiveAnalysisDashboard.tsx]
        Narr --> UI
        Insuff --> UI
        UI -->|Domain Graphs| MultiDomain[Multi-Domain Trends<br/>7d / 30d / 90d Filters]
        UI -->|Caregiver Hub| ActDash[DailyActivitySection.tsx<br/>Sleep & Routine Trends]
        UI -->|Audit History| Audit[cognitive_analysis_history<br/>Timestamped Explanations]
    end
```

---

## 1. System Execution Flow

### Step 1: Multi-Modal Data Capture
- **Patient Game Session**: The patient plays any of the 11 cognitive games. Raw interactions (canvas strokes, response latencies, voice transcripts, navigation turns) are converted into structured metrics and posted to `/api/state` with action `session:add`.
- **Caregiver Daily Log**: The caregiver submits daily observations (sleep hours, medication status, routine completion) via the Daily Activity UI, posted to `/api/state` with action `daily-activity:save`.

### Step 2: Normalization & Personal Baselines
- Raw game scores and durations are passed into `normalizeGameSession()`. Primary cognitive domains (`memory`, `attention`, `reaction_speed`, `visuospatial`, `language`, etc.) are scored on a normalized 0-100 scale.
- For patients with $<5$ lifetime sessions, scores contribute to personal baseline establishment. Subsequent sessions evaluate performance against this personalized baseline.

### Step 3: Feature Engineering & Sufficiency Gating
- `buildPatientFeatures()` aggregates game sessions and activity logs across 7-day and 30-day lookback windows.
- Computes:
  - 7d/30d moving averages and variances.
  - Linear regression slopes over 14-30 days to identify trajectories.
  - Baseline deviation percentages.
  - Medication adherence percentages and sleep disruption indicators.
- **Sufficiency Gate**: Checks whether the patient has at least 3 game sessions and 3 daily logs. If not, raw charts are displayed alongside a friendly message encouraging continued participation.

### Step 4: Random Forest Inference & TreeSHAP Attribution
- When data is sufficient, the 18-dimensional feature vector is evaluated by the calibrated Random Forest ensemble (`lib/ml/models/cognitive-risk-rf-v1.json`).
- Outputs continuous risk score $P(\text{progression}) \in [0.00, 1.00]$ and categorical level (`Low`, `Moderate`, `High`).
- The TreeSHAP engine (`lib/ml/explainability.ts`) calculates exact feature attributions:
  - Factors pushing the score higher (`increases_risk`).
  - Factors buffering the score lower (`decreases_risk`).
- Generates deterministic, non-causative human-readable explanations.

### Step 5: Dashboard Presentation & Clinical Audit
- Results are rendered in the Caregiver Portal:
  - **Progression Risk Card**: High-contrast, calm badge with score and confidence.
  - **SHAP "Why This Result" Breakdown**: Ranked factor cards with plain-language explanations.
  - **Multi-Domain Game Charts**: Interactive Recharts graphs with 7d, 30d, and 90d filters.
  - **Daily Activity Trends**: Longitudinal charts for sleep, medication adherence, and routine completion.
  - **Decision History**: Table of historical evaluations with "View Explanation" modals.
  - **Model Observability Panel**: Version, active tree count, baseline prior, and inference health.

---

## 2. API Contracts & Database Schema

### Database Tables (Extended via Migration `20260918000000_cognitive_monitoring_xai.sql`)

1. **`activity_sessions`** (extended):
   - Added: `accuracy`, `reaction_time_ms`, `completion_time_ms`, `errors`, `attempts`, `cognitive_domain_scores` (JSONB), `raw_metrics` (JSONB).
2. **`daily_activity_logs`**:
   - `patient_email`, `caregiver_email`, `activity_date` (UNIQUE constraint per patient/date), `sleep_quality`, `sleep_duration_hours`, `medication_status`, `physical_activity_level`, `routine_completion`, `mood`, `behaviour_notes`.
3. **`patient_cognitive_baselines`**:
   - `patient_email`, `memory_baseline`, `attention_baseline`, `reaction_baseline`, `accuracy_baseline`, `language_baseline`, `visuospatial_baseline`, `executive_baseline`, `established_sessions`, `is_established`.
4. **`cognitive_analysis_history`**:
   - `patient_email`, `risk_score`, `risk_level`, `confidence`, `data_window`, `feature_vector` (JSONB), `explanation` (JSONB), `created_at`.

### API Endpoints

1. **`GET /api/cognitive-analysis?patient_email=...`**:
   - Authenticated endpoint returning `CognitiveAnalysisOutput`, historical analysis records, and current activity trends.
2. **`GET /api/state`**:
   - Returns full application state including `dailyActivities`, `activityTrends`, `cognitiveAnalysis`, and `analysisHistory`.
3. **`POST /api/state`**:
   - `action: "daily-activity:save"`: Upserts daily caregiver log (prevents duplicate dates).
   - `action: "daily-activity:delete"`: Deletes log for a given date.
   - `action: "session:add"`: Normalizes game telemetry, calculates domain scores, updates baseline, and triggers adaptive difficulty.

---

## 3. Ethical and Safety Guarantees

1. **Non-Diagnostic Tool**: All UI pages and exports carry prominent alerts clarifying that Neurovia does not provide clinical diagnoses.
2. **Deterministic Explanations**: Explanations are mathematically derived from TreeSHAP values, avoiding hallucinated justifications.
3. **Non-Causal Language**: System communication describes observed patterns and feature contributions without claiming biological causation.
4. **Data Privacy**: Patient data is isolated using Supabase Row Level Security (RLS) with explicit caregiver-patient connection policies.
