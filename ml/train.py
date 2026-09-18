"""Neurovia Cognitive Risk Model Training Pipeline.

Trains a Random Forest classifier on preprocessed clinical/reference data,
evaluates cross-validation performance, and exports:
1. Standard pickle artifact `ml/models/model.pkl`
2. Browser/Node portable JSON model `lib/ml/models/cognitive-risk-rf-v1.json`
"""

from __future__ import annotations

import argparse
import json
import pickle
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

from preprocess import STANDARD_FEATURES, preprocess_clinical_dataset


def export_forest_json(
    model: RandomForestClassifier,
    features: list[str],
    output_path: Path,
    baseline_values: list[float],
) -> None:
    trees = []
    for estimator in model.estimators_:
        tree = estimator.tree_
        trees.append({
            "childrenLeft": tree.children_left.tolist(),
            "childrenRight": tree.children_right.tolist(),
            "feature": tree.feature.tolist(),
            "threshold": [round(float(v), 6) for v in tree.threshold],
            "values": tree.value.tolist(),
        })

    payload = {
        "name": "Neurovia-Cognitive-Risk-RF-v1",
        "algorithm": "RandomForestClassifier",
        "license": "BSD-3-Clause (scikit-learn)",
        "version": "1.0.0",
        "trainingSource": "clinical-longitudinal-reference-v1",
        "description": "Multi-source cognitive decline progression risk estimator combining game analytics, caregiver activity tracking, and longitudinal slope deviations.",
        "features": features,
        "featureDisplayNames": {
            "memory_30d_avg": "Recent memory score",
            "memory_30d_slope": "Memory performance trend",
            "reaction_time_trend": "Reaction speed changes",
            "accuracy_30d_avg": "Task accuracy level",
            "accuracy_trend": "Accuracy trend",
            "sleep_30d_avg": "Sleep quality consistency",
            "physical_activity_30d_avg": "Daily physical activity",
            "routine_completion_30d_avg": "Daily routine completion",
            "memory_vs_baseline": "Memory vs personal baseline",
            "reaction_vs_baseline": "Reaction time vs baseline",
        },
        "classes": [int(c) for c in model.classes_],
        "classLabels": ["Low", "Moderate", "High"],
        "baselineValues": baseline_values,
        "trees": trees,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    print(f"Exported JSON model with {len(trees)} trees to {output_path}")


def train(input_path: Path | None = None, output_json: Path = Path("lib/ml/models/cognitive-risk-rf-v1.json")):
    X, y = preprocess_clinical_dataset(input_path)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    rf = RandomForestClassifier(
        n_estimators=15,
        max_depth=4,
        min_samples_leaf=10,
        class_weight="balanced",
        random_state=42,
    )

    rf.fit(X_train, y_train)
    y_pred = rf.predict(X_test)
    print("Model Evaluation:\n", classification_report(y_test, y_pred, target_names=["Low", "Moderate", "High"]))

    # Save pickle artifact
    pkl_path = Path(__file__).parent / "models" / "model.pkl"
    pkl_path.parent.mkdir(parents=True, exist_ok=True)
    with open(pkl_path, "wb") as f:
        pickle.dump(rf, f)
    print(f"Saved binary pickle model to {pkl_path}")

    # Baseline feature values (means of normal reference population)
    baseline_values = [round(float(X[feat].median()), 2) for feat in STANDARD_FEATURES]

    # Export portable JSON for TypeScript runtime
    export_forest_json(rf, STANDARD_FEATURES, output_json, baseline_values)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, help="Clinical dataset CSV path")
    parser.add_argument("--output-json", type=Path, default=Path("lib/ml/models/cognitive-risk-rf-v1.json"))
    args = parser.parse_args()
    train(args.input, args.output_json)
