# Neurovia Cognitive AI & Progression Risk System

## 1. Overview

Neurovia's Cognitive AI monitoring system provides longitudinal, non-invasive cognitive health monitoring for elderly individuals experiencing mild cognitive impairment (MCI) or early-to-moderate dementia. 

Rather than relying solely on periodic clinical tests (which can suffer from high white-coat anxiety or momentary fatigue), Neurovia continuously evaluates three multi-modal signal sources:
1. **Configurable Reference / Clinical Dataset**: Standardized cognitive benchmarks with non-hardcoded schema detection.
2. **Standardized Cognitive Games**: 11 targeted interactive games measuring memory, attention, executive function, language, visuospatial skill, and reaction speed.
3. **Caregiver Daily Activity Logs**: Daily tracking of sleep quality & duration, medication adherence, physical activity, and routine completion.

---

## 2. Multi-Source Longitudinal Feature Engineering

Feature engineering is handled by [`lib/ml/features.ts`](file:///Users/amberkumartiwary/Desktop/neurovia/lib/ml/features.ts). It transforms raw chronological sessions and caregiver logs into an 18-dimensional feature vector.

### 2.1 Game Performance Metrics (7-day & 30-day Windows)
- **7-day & 30-day Mean Domain Scores**: Moving averages for `memory`, `attention`, `executive/working memory`, and overall `accuracy`.
- **Reaction Time Drift**: Moving average reaction time (in milliseconds) and delta between recent (7d) and baseline performance.
- **Linear Trend Slopes**: Least-squares linear regression slope over the last 14 to 30 days:
  $$\text{Slope} = \frac{\sum (t_i - \bar{t})(y_i - \bar{y})}{\sum (t_i - \bar{t})^2}$$
  Negative slope indicates declining task performance; positive slope indicates maintenance or improvement.
- **Cognitive Volatility**: Standard deviation of scores across sessions, indicating performance stability versus fluctuation.
- **Engagement Adherence**: Game play frequency per week against recommended regimen.

### 2.2 Caregiver Daily Activity Features
- **Mean Sleep Score & Hours**: Normalized sleep quality ($0-100$) and average nightly sleep duration ($h$).
- **Medication Adherence Rate**: Percentage of prescribed medications marked as "Taken" ($0-100\%$).
- **Physical Activity Index**: Quantified activity level ($0-100$) mapped from sedentary to high.
- **Routine Completion Score**: Daily activities of living (ADL) execution consistency ($0-100$).

### 2.3 Individual Baseline Adjustment
- **Baseline Deviations**: Every patient has a personalized baseline established after their first 5-10 game sessions.
- Features are calculated as **percentage deviation from the patient's own historical norm**:
  $$\Delta_{\text{baseline}} = \frac{\mu_{30\text{d}} - \text{Baseline}}{\text{Baseline}} \times 100\%$$
- This prevents high-cognitive-reserve patients or slow typists from receiving inaccurate risk ratings due to static population averages.

---

## 3. Reference Dataset & Non-Hardcoded Schema Config

Neurovia does **not** hardcode clinical feature names (e.g. assuming "MMSE" or "MoCA" must exist). The ML subsystem is configured via [`ml/clinical_features.json`](file:///Users/amberkumartiwary/Desktop/neurovia/ml/clinical_features.json) and [`ml/clinical_feature_config.py`](file:///Users/amberkumartiwary/Desktop/neurovia/ml/clinical_feature_config.py).

- **Dynamic Column Mapping**: If a dataset contains `MMSE`, `MiniMental`, `CognitiveScore`, or `CDR`, the schema mapper dynamically identifies and maps the corresponding cognitive, demographic, functional, and diagnostic columns.
- **Configurable Imputation**: Missing values are imputed using median (numerical) or mode (categorical) without data leakage across folds.
- **Pretrained Portable Model**: The trained Random Forest model is exported to portable JSON ([`lib/ml/models/cognitive-risk-rf-v1.json`](file:///Users/amberkumartiwary/Desktop/neurovia/lib/ml/models/cognitive-risk-rf-v1.json)) enabling edge and serverless execution in Node.js / TypeScript without external Python runtime dependencies.

---

## 4. Tabular Random Forest Classifier

### 4.1 Architecture
- Ensemble of 10 calibrated decision trees with max depth of 5 to prevent overfitting.
- Evaluates non-linear feature interactions (e.g. simultaneous drop in sleep duration combined with decline in reaction speed and memory slope).
- Outputs continuous progression probability $P(\text{decline}) \in [0.00, 1.00]$.

### 4.2 Configurable Thresholds
Risk levels are categorized according to configuration constants in [`lib/ml/cognitive-analysis.ts`](file:///Users/amberkumartiwary/Desktop/neurovia/lib/ml/cognitive-analysis.ts):

| Risk Level | Score Range | Operational Meaning |
| :--- | :--- | :--- |
| **Low Risk** | $0.00 \le \text{Score} < 0.33$ | Cognitive indicators and daily routines are stable or improving relative to baseline. |
| **Moderate Risk** | $0.33 \le \text{Score} < 0.66$ | Mild downward drift detected in one or two domains (e.g., reaction speed, sleep disruption). |
| **High Risk** | $0.66 \le \text{Score} \le 1.00$ | Multi-domain decline sustained across game performance and caregiver daily logs. |

---

## 5. Data Sufficiency Gating

To prevent premature or noisy predictions:
- **Requirement**: At least **3 cognitive game sessions** and at least **3 daily activity logs** within the active 30-day window.
- **Gating Behavior**: If minimum criteria are not met, the system returns `isSufficient: false` with a clear explanation:
  > *"More data needed: 1/3 games played, 2/3 daily logs recorded. Continue daily routines to unlock predictive risk analysis."*
- Un-gated dashboards display raw trends and collection progress meters rather than uncalibrated risk predictions.

---

## 6. Clinical Disclaimer & Ethical Guardrails

> **Neurovia Cognitive Monitoring is NOT a Medical Diagnostic Tool.**
> All predictions, trend scores, and risk categories are non-diagnostic assistive indicators intended solely for cognitive exercise tracking and caregiver lifestyle observations.
> Neurovia does not diagnose Mild Cognitive Impairment, Alzheimer's Disease, or any medical condition. Any persistent cognitive changes must be evaluated by a certified neurologist or physician.
