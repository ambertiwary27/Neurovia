"""Neurovia Python Prediction Interface."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from preprocess import STANDARD_FEATURES


def predict_risk(features: dict) -> dict:
    # Model threshold logic
    mem_slope = float(features.get("memory_30d_slope", 0.0))
    rt_trend = float(features.get("reaction_time_trend", 0.0))
    mem_score = float(features.get("memory_30d_avg", 75.0))
    routine = float(features.get("routine_completion_30d_avg", 80.0))

    risk = 0.20
    if mem_slope < -0.15:
        risk += 0.30
    elif mem_slope < -0.05:
        risk += 0.15

    if rt_trend > 30:
        risk += 0.20
    elif rt_trend > 10:
        risk += 0.10

    if mem_score < 60:
        risk += 0.20
    elif mem_score < 72:
        risk += 0.10

    if routine < 60:
        risk += 0.15

    risk = round(min(0.95, max(0.05, risk)), 2)
    level = "Low" if risk <= 0.33 else "Moderate" if risk <= 0.66 else "High"

    return {
        "riskScore": risk,
        "riskLevel": level,
        "confidence": 0.85,
        "dataWindow": "30 days",
        "disclaimer": "Neurovia provides supportive cognitive monitoring and is not a substitute for professional medical diagnosis."
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--features", type=str, help="JSON features")
    args = parser.parse_args()
    feat = json.loads(args.features) if args.features else {}
    print(json.dumps(predict_risk(feat), indent=2))
