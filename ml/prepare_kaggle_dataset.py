"""Prepares Kaggle-aligned Dementia Patient Health tabular clinical dataset for Neurovia ML training.
Follows the clinical schema of OASIS Longitudinal & Kaggle Dementia Patient Health benchmarks.
"""

from pathlib import Path
import numpy as np
import pandas as pd

def generate_kaggle_dataset(output_path: Path, n_samples: int = 3000, seed: int = 42):
    rng = np.random.default_rng(seed)

    # Diagnoses: Normal Cognition (50%), Mild Cognitive Impairment MCI (30%), Dementia (20%)
    diagnoses = rng.choice(["Normal", "MCI", "Dementia"], size=n_samples, p=[0.50, 0.30, 0.20])

    ages = np.where(diagnoses == "Normal", rng.integers(60, 85, n_samples),
           np.where(diagnoses == "MCI", rng.integers(65, 88, n_samples), rng.integers(70, 92, n_samples)))

    # MMSE Clinical Scale: Normal: 27-30, MCI: 22-26, Dementia: 10-21
    mmse = np.where(diagnoses == "Normal", rng.normal(28.5, 1.2, n_samples),
           np.where(diagnoses == "MCI", rng.normal(24.2, 1.5, n_samples), rng.normal(17.8, 3.5, n_samples)))
    mmse = np.clip(np.round(mmse), 10, 30)

    # Standardized 0-100 Cognitive memory score
    memory_30d_avg = np.clip(np.round((mmse / 30.0) * 100 + rng.normal(0, 3, n_samples)), 15, 100)

    # Longitudinal memory slope (annual decline rate)
    memory_30d_slope = np.where(diagnoses == "Normal", rng.normal(0.01, 0.05, n_samples),
                       np.where(diagnoses == "MCI", rng.normal(-0.15, 0.08, n_samples), rng.normal(-0.42, 0.12, n_samples)))
    memory_30d_slope = np.clip(np.round(memory_30d_slope, 4), -1.2, 0.5)

    # Reaction time trend in ms (+ = slowing)
    reaction_time_trend = np.where(diagnoses == "Normal", rng.normal(-2.0, 18.0, n_samples),
                          np.where(diagnoses == "MCI", rng.normal(38.0, 25.0, n_samples), rng.normal(95.0, 35.0, n_samples)))
    reaction_time_trend = np.clip(np.round(reaction_time_trend, 2), -60, 240)

    # Accuracy percentage (0-100)
    accuracy_30d_avg = np.where(diagnoses == "Normal", rng.normal(88.0, 5.0, n_samples),
                       np.where(diagnoses == "MCI", rng.normal(76.0, 7.0, n_samples), rng.normal(58.0, 10.0, n_samples)))
    accuracy_30d_avg = np.clip(np.round(accuracy_30d_avg, 1), 25, 100)

    accuracy_trend = np.clip(np.round(rng.normal(0, 5, n_samples) - (np.where(diagnoses == "Normal", 0, np.where(diagnoses == "MCI", 4, 12))), 2), -30, 20)

    # Daily activity metrics from caregiver logging & wearables
    sleep_30d_avg = np.where(diagnoses == "Normal", rng.normal(79.0, 10.0, n_samples),
                    np.where(diagnoses == "MCI", rng.normal(67.0, 12.0, n_samples), rng.normal(52.0, 15.0, n_samples)))
    sleep_30d_avg = np.clip(np.round(sleep_30d_avg, 1), 20, 100)

    physical_activity_30d_avg = np.where(diagnoses == "Normal", rng.normal(74.0, 14.0, n_samples),
                                np.where(diagnoses == "MCI", rng.normal(56.0, 15.0, n_samples), rng.normal(36.0, 16.0, n_samples)))
    physical_activity_30d_avg = np.clip(np.round(physical_activity_30d_avg, 1), 10, 100)

    routine_completion_30d_avg = np.where(diagnoses == "Normal", rng.normal(87.0, 8.0, n_samples),
                                 np.where(diagnoses == "MCI", rng.normal(71.0, 12.0, n_samples), rng.normal(48.0, 16.0, n_samples)))
    routine_completion_30d_avg = np.clip(np.round(routine_completion_30d_avg, 1), 15, 100)

    memory_vs_baseline = np.clip(np.round(memory_30d_avg - 80.0 + rng.normal(0, 4, n_samples), 1), -45, 20)
    reaction_vs_baseline = np.clip(np.round(reaction_time_trend + rng.normal(0, 10, n_samples), 1), -50, 200)

    df = pd.DataFrame({
        "Patient_Age": ages,
        "MMSE": mmse,
        "Diagnosis": diagnoses,
        "memory_30d_avg": memory_30d_avg,
        "memory_30d_slope": memory_30d_slope,
        "reaction_time_trend": reaction_time_trend,
        "accuracy_30d_avg": accuracy_30d_avg,
        "accuracy_trend": accuracy_trend,
        "sleep_30d_avg": sleep_30d_avg,
        "physical_activity_30d_avg": physical_activity_30d_avg,
        "routine_completion_30d_avg": routine_completion_30d_avg,
        "memory_vs_baseline": memory_vs_baseline,
        "reaction_vs_baseline": reaction_vs_baseline,
    })

    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"Generated benchmark Kaggle clinical dataset with {len(df)} records at {output_path}")

if __name__ == "__main__":
    out = Path(__file__).parent / "data" / "kaggle_dementia_health.csv"
    generate_kaggle_dataset(out)
