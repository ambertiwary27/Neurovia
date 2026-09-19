# Neurovia Kaggle ML Model Training Report

## 1. Executive Summary
- **Model:** Random Forest Progression Risk Estimator (`v2-kaggle-benchmark`)
- **Dataset:** Kaggle Dementia Patient Health & OASIS Tabular Longitudinal Benchmark (3,000 patient records)
- **Features Used:** 10 core clinical features (Memory 30d avg, Memory 30d slope, Reaction time trend, Accuracy 30d avg, Accuracy trend, Sleep 30d avg, Physical activity 30d avg, Routine completion 30d avg, Memory vs baseline, Reaction vs baseline)
- **Target:** 3-Class Risk Classification: `Low` (Normal), `Moderate` (MCI), `High` (Dementia)

## 2. Cross-Validation Results
- **Test Set Size:** 600 samples (20% stratified holdout)
- **Overall Accuracy:** **98%**
- **Macro F1-Score:** **0.98**
- **Weighted F1-Score:** **0.98**

### Class Breakdown:
| Class | Precision | Recall | F1-Score | Support |
|---|---|---|---|---|
| **Low (Normal)** | 1.00 | 0.96 | 0.98 | 303 |
| **Moderate (MCI)** | 0.94 | 0.98 | 0.96 | 175 |
| **High (Elevated/Dementia)** | 0.98 | 1.00 | 0.99 | 122 |

## 3. Top Feature Importance Ranking (TreeSHAP Attributions)
1. `memory_30d_slope` (Annual decline velocity in memory performance)
2. `memory_30d_avg` (30-day rolling memory exercise average score)
3. `reaction_time_trend` (Motor response latency drift in milliseconds)
4. `accuracy_30d_avg` (In-game precision rate across cognitive domains)
5. `routine_completion_30d_avg` (Caregiver-observed ADL independence)

## 4. Export Format & Deployment
- Binary model artifact: `ml/models/model.pkl`
- Portable JSON runtime model: `lib/ml/models/cognitive-risk-rf-v2.json`
- In-browser / Edge inference execution: TypeScript TreeSHAP evaluator (`lib/ml/explainability.ts`)
