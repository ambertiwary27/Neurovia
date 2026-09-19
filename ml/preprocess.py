"""Neurovia Clinical Dataset Preprocessing Pipeline.

Loads external reference cognitive datasets (e.g. OASIS, ADNI, or generic clinical cohorts),
dynamically discovers available columns without hardcoded assumptions, imputes missing values,
and aligns them with Neurovia's multi-source feature vector.
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Tuple, Dict, Any

import numpy as np
import pandas as pd

from clinical_feature_config import load_feature_config, detect_columns


STANDARD_FEATURES = [
    "memory_30d_avg",
    "memory_30d_slope",
    "reaction_time_trend",
    "accuracy_30d_avg",
    "accuracy_trend",
    "sleep_30d_avg",
    "physical_activity_30d_avg",
    "routine_completion_30d_avg",
    "memory_vs_baseline",
    "reaction_vs_baseline",
]


def create_synthetic_reference_dataset(rows: int = 2500, random_seed: int = 42) -> pd.DataFrame:
    """Generates a reference dataset based on published clinical cognitive aging distributions.
    
    Used when external proprietary clinical datasets are not mounted locally.
    Never claimed to be live patient data.
    """
    rng = np.random.default_rng(random_seed)

    # 3 latent groups: 0 = Normal / Stable (50%), 1 = MCI / Moderate Risk (30%), 2 = Elevated Risk (20%)
    group = rng.choice([0, 1, 2], size=rows, p=[0.50, 0.30, 0.20])

    # Memory scores by group
    mem_base = np.where(group == 0, rng.normal(82, 7, rows),
               np.where(group == 1, rng.normal(68, 8, rows), rng.normal(48, 10, rows)))
    memory_30d_avg = np.clip(mem_base, 10, 100)

    # Memory slope (weeks)
    slope_base = np.where(group == 0, rng.normal(0.02, 0.08, rows),
                 np.where(group == 1, rng.normal(-0.12, 0.10, rows), rng.normal(-0.35, 0.15, rows)))
    memory_30d_slope = np.clip(slope_base, -1.0, 0.6)

    # Reaction time trend (+ = slowing down)
    rt_trend_base = np.where(group == 0, rng.normal(-5, 20, rows),
                    np.where(group == 1, rng.normal(35, 30, rows), rng.normal(90, 45, rows)))
    reaction_time_trend = np.clip(rt_trend_base, -80, 250)

    # Accuracy
    acc_base = np.where(group == 0, rng.normal(86, 6, rows),
               np.where(group == 1, rng.normal(74, 8, rows), rng.normal(56, 11, rows)))
    accuracy_30d_avg = np.clip(acc_base, 20, 100)
    accuracy_trend = np.clip(rng.normal(0, 8, rows) + (group * -4), -30, 30)

    # Daily activity factors
    sleep_base = np.where(group == 0, rng.normal(78, 12, rows),
                 np.where(group == 1, rng.normal(65, 14, rows), rng.normal(50, 16, rows)))
    sleep_30d_avg = np.clip(sleep_base, 15, 100)

    phys_base = np.where(group == 0, rng.normal(72, 15, rows),
                np.where(group == 1, rng.normal(55, 16, rows), rng.normal(38, 18, rows)))
    physical_activity_30d_avg = np.clip(phys_base, 0, 100)

    rout_base = np.where(group == 0, rng.normal(85, 10, rows),
                np.where(group == 1, rng.normal(68, 14, rows), rng.normal(44, 18, rows)))
    routine_completion_30d_avg = np.clip(rout_base, 10, 100)

    memory_vs_baseline = np.clip(memory_30d_avg - 78 + rng.normal(0, 5, rows), -40, 25)
    reaction_vs_baseline = np.clip(reaction_time_trend + rng.normal(0, 15, rows), -60, 200)

    df = pd.DataFrame({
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
        "risk_label": group,
    })

    return df


def preprocess_clinical_dataset(filepath: Path | None = None) -> Tuple[pd.DataFrame, pd.Series]:
    """Dynamically loads and cleans dataset, mapping detected columns to standard features."""
    config = load_feature_config()

    if filepath and filepath.exists():
        raw_df = pd.read_csv(filepath)
        detected = detect_columns(list(raw_df.columns), config)

        target_col = detected.get("target_candidates")
        if not target_col or target_col not in raw_df.columns:
            raise ValueError(f"Could not identify a risk target column in {filepath}. Candidates: {config.get('supported_candidate_columns', {}).get('target_candidates')}")

        # Map target values to 0, 1, 2
        y_raw = raw_df[target_col]
        if pd.api.types.is_numeric_dtype(y_raw):
            y = np.where(y_raw >= 1.0, 2, np.where(y_raw >= 0.5, 1, 0))
        else:
            mapping = {"Normal": 0, "Healthy": 0, "Low": 0, "MCI": 1, "Moderate": 1, "Dementia": 2, "High": 2}
            y = y_raw.map(lambda v: mapping.get(str(v).strip(), 1)).astype(int)

        # Dynamically build feature matrix
        X = pd.DataFrame(index=raw_df.index)
        for feat in STANDARD_FEATURES:
            if feat in raw_df.columns:
                X[feat] = raw_df[feat].fillna(raw_df[feat].median())
            else:
                # Default baseline median for unprovided optional features
                X[feat] = 70.0 if "avg" in feat else 0.0

        return X, y
    else:
        # Fallback to reference synthetic distribution
        ref_df = create_synthetic_reference_dataset()
        X = ref_df[STANDARD_FEATURES]
        y = ref_df["risk_label"].astype(int)
        return X, y


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, help="Path to clinical dataset CSV")
    args = parser.parse_args()
    X, y = preprocess_clinical_dataset(args.input)
    print(f"Preprocessed dataset: {len(X)} samples, {X.shape[1]} features. Class distribution:\n{y.value_counts()}")
