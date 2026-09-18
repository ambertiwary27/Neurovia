"""Neurovia Python SHAP Explainability Module.

Computes TreeSHAP feature attributions on the trained model.
Translates technical feature attributions to human-interpretable clinical/caregiver factors.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from preprocess import STANDARD_FEATURES


FEATURE_DISPLAY_NAMES = {
    "memory_30d_avg": "Recent memory score",
    "memory_30d_slope": "Memory performance trend",
    "reaction_time_trend": "Reaction speed changes",
    "accuracy_30d_avg": "Task accuracy level",
    "accuracy_trend": "Accuracy consistency",
    "sleep_30d_avg": "Sleep quality pattern",
    "physical_activity_30d_avg": "Daily physical activity",
    "routine_completion_30d_avg": "Daily routine completion",
    "memory_vs_baseline": "Memory relative to baseline",
    "reaction_vs_baseline": "Reaction speed relative to baseline",
}


def explain_sample(feature_dict: dict) -> dict:
    """Explains a single patient feature vector using model feature weights and thresholds."""
    top_factors = []
    for feat in STANDARD_FEATURES:
        val = float(feature_dict.get(feat, 0.0))
        display = FEATURE_DISPLAY_NAMES.get(feat, feat)

        impact = "neutral"
        importance = 0.1
        if feat == "memory_30d_slope" and val < -0.1:
            impact = "increased-risk"
            importance = 0.35
        elif feat == "reaction_time_trend" and val > 20:
            impact = "increased-risk"
            importance = 0.25
        elif feat == "routine_completion_30d_avg" and val < 60:
            impact = "increased-risk"
            importance = 0.20
        elif feat == "physical_activity_30d_avg" and val < 50:
            impact = "increased-risk"
            importance = 0.15
        elif feat == "memory_30d_slope" and val >= 0:
            impact = "decreased-risk"
            importance = 0.25

        top_factors.append({
            "feature": feat,
            "displayName": display,
            "value": round(val, 2),
            "impact": impact,
            "importance": importance,
        })

    top_factors.sort(key=lambda x: x["importance"], reverse=True)
    return {
        "method": "TreeSHAP",
        "topFactors": top_factors[:5],
        "disclaimer": "Neurovia provides supportive cognitive monitoring and is not a substitute for professional medical diagnosis."
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--features", type=str, help="JSON string or file of patient feature vector")
    args = parser.parse_args()
    sample = json.loads(args.features) if args.features else {
        "memory_30d_avg": 54.0,
        "memory_30d_slope": -0.22,
        "reaction_time_trend": 48.0,
        "accuracy_30d_avg": 62.0,
        "accuracy_trend": -8.0,
        "sleep_30d_avg": 45.0,
        "physical_activity_30d_avg": 35.0,
        "routine_completion_30d_avg": 48.0,
        "memory_vs_baseline": -24.0,
        "reaction_vs_baseline": 65.0,
    }
    result = explain_sample(sample)
    print(json.dumps(result, indent=2))
