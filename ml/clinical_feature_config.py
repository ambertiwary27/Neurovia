"""Neurovia Clinical Feature Configuration.

Defines dynamic feature schema rules. Does NOT assume MMSE, MoCA, ADAS-Cog,
or any specific clinical column must be present. Dynamically inspects
dataset headers and constructs mapping.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional


SCHEMA_PATH = Path(__file__).parent / "clinical_features.json"


def load_feature_config() -> Dict[str, Any]:
    if SCHEMA_PATH.exists():
        with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def detect_columns(df_columns: List[str], config: Dict[str, Any]) -> Dict[str, Optional[str]]:
    """Dynamically matches dataframe columns to standardized cognitive & clinical concepts."""
    candidates = config.get("supported_candidate_columns", {})
    detected = {}

    lower_map = {col.lower(): col for col in df_columns}

    for concept, candidate_list in candidates.items():
        found = None
        for candidate in candidate_list:
            if candidate in df_columns:
                found = candidate
                break
            elif candidate.lower() in lower_map:
                found = lower_map[candidate.lower()]
                break
        detected[concept] = found

    return detected
