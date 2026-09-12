"""Train Neurovia's free Random Forest difficulty model.

The checked-in model is bootstrapped with deterministic synthetic examples so
the product works before a consented, de-identified dataset exists. Replace the
CSV input with exported training data when the dataset is large enough.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier


FEATURES = [
    "current_score",
    "recent_average",
    "score_trend",
    "duration_seconds",
    "plays",
    "current_level",
]


def bootstrap_data(rows: int = 3000) -> pd.DataFrame:
    rng = np.random.default_rng(2707)
    score = rng.integers(0, 101, rows)
    recent = np.clip(score + rng.normal(0, 15, rows), 0, 100)
    trend = np.clip(rng.normal(0, 13, rows), -45, 45)
    duration = rng.integers(8, 181, rows)
    plays = rng.integers(0, 75, rows)
    level = rng.integers(1, 51, rows)

    readiness = 0.54 * score + 0.30 * recent + 0.14 * trend
    readiness -= np.maximum(0, duration - 75) * 0.06
    readiness += np.minimum(plays, 25) * 0.12
    target = np.where(readiness >= 91, 2, np.where(readiness >= 70, 1, np.where(readiness < 43, -1, 0)))
    target = np.where((level >= 49) & (target > 1), 1, target)
    target = np.where((level == 1) & (target < 0), 0, target)
    return pd.DataFrame(
        np.column_stack([score, recent, trend, duration, plays, level, target]),
        columns=[*FEATURES, "level_delta"],
    )


def export_forest(model: RandomForestClassifier, output: Path) -> None:
    trees = []
    for estimator in model.estimators_:
        tree = estimator.tree_
        trees.append(
            {
                "childrenLeft": tree.children_left.tolist(),
                "childrenRight": tree.children_right.tolist(),
                "feature": tree.feature.tolist(),
                "threshold": [round(float(value), 6) for value in tree.threshold],
                "values": tree.value[:, 0, :].tolist(),
            }
        )
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(
            {
                "name": "Neurovia-RF-v1",
                "algorithm": "RandomForestClassifier",
                "license": "BSD-3-Clause (scikit-learn)",
                "trainingData": "deterministic-bootstrap-v1",
                "features": FEATURES,
                "classes": [int(value) for value in model.classes_],
                "trees": trees,
            },
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, help="Optional consented CSV with features and level_delta")
    parser.add_argument("--output", type=Path, default=Path("lib/ml/models/adaptive-rf-v1.json"))
    args = parser.parse_args()
    frame = pd.read_csv(args.input) if args.input else bootstrap_data()
    missing = [column for column in [*FEATURES, "level_delta"] if column not in frame]
    if missing:
        raise SystemExit(f"Missing columns: {', '.join(missing)}")
    model = RandomForestClassifier(
        n_estimators=21,
        max_depth=5,
        min_samples_leaf=12,
        class_weight="balanced",
        random_state=2707,
    )
    model.fit(frame[FEATURES], frame["level_delta"].astype(int))
    export_forest(model, args.output)
    print(f"Saved {model.n_estimators} trees to {args.output}")


if __name__ == "__main__":
    main()
