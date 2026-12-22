"""Reusable prediction helper using the saved preprocessing + model pipeline."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = PROJECT_ROOT / "backend" / "ml_models"

_CACHE: dict[str, Any] = {}


def load_artifacts(models_dir: Path | None = None) -> tuple[Any, Any, dict[str, Any]]:
    target_dir = models_dir or MODELS_DIR
    cache_key = str(target_dir)
    if cache_key in _CACHE:
        return _CACHE[cache_key]

    pipeline_path = target_dir / "stress_pipeline.joblib"
    encoder_path = target_dir / "label_encoder.joblib"
    metadata_path = target_dir / "model_metadata.json"

    for path in (pipeline_path, encoder_path, metadata_path):
        if not path.is_file():
            raise FileNotFoundError(
                f"Missing ML artifact: {path}. Run `python ml_training/train_model.py` first."
            )

    pipeline = joblib.load(pipeline_path)
    label_encoder = joblib.load(encoder_path)
    with metadata_path.open("r", encoding="utf-8") as f:
        metadata = json.load(f)

    _CACHE[cache_key] = (pipeline, label_encoder, metadata)
    return pipeline, label_encoder, metadata


def predict_from_answers(answers: dict[str, Any], models_dir: Path | None = None) -> dict[str, Any]:
    pipeline, label_encoder, metadata = load_artifacts(models_dir)
    feature_order: list[str] = metadata["feature_order"]
    schema_by_name = {f["name"]: f for f in metadata["feature_schema"]}

    row: dict[str, Any] = {}
    errors: dict[str, str] = {}

    for col in feature_order:
        if col not in answers or answers[col] is None or answers[col] == "":
            errors[col] = "This field is required."
            continue

        spec = schema_by_name[col]
        raw_val = answers[col]

        if spec["dtype"] in ("int", "float"):
            try:
                num_val = float(raw_val)
            except (TypeError, ValueError):
                errors[col] = "Must be a valid number."
                continue

            if num_val < spec["min"] or num_val > spec["max"]:
                errors[col] = f"Value must be between {spec['min']} and {spec['max']}."
                continue

            row[col] = int(round(num_val)) if spec["dtype"] == "int" else num_val
        else:
            str_val = str(raw_val)
            allowed = spec.get("options") or []
            if allowed and str_val not in allowed:
                errors[col] = f"Must be one of: {', '.join(allowed)}."
                continue
            row[col] = str_val

    if errors:
        raise ValueError(json.dumps(errors))

    df_input = pd.DataFrame([row], columns=feature_order)
    encoded_pred = pipeline.predict(df_input)[0]
    predicted_label = str(label_encoder.inverse_transform([encoded_pred])[0])

    probabilities: dict[str, float] = {}
    if hasattr(pipeline, "predict_proba"):
        proba = pipeline.predict_proba(df_input)[0]
        for idx, prob in enumerate(proba):
            cls_label = str(label_encoder.inverse_transform([idx])[0])
            probabilities[cls_label] = round(float(prob), 4)

    return {
        "predicted_class": predicted_label,
        "predicted_encoded_index": int(encoded_pred),
        "probabilities": probabilities,
        "model_used": metadata["selected_model"],
        "target_column": metadata["dataset"]["target_column"],
        "validated_answers": row,
    }


if __name__ == "__main__":
    _, _, meta = load_artifacts()
    sample = {f["name"]: f["default"] for f in meta["feature_schema"]}
    print("Sample input:", sample)
    print("Prediction:", json.dumps(predict_from_answers(sample), indent=2))
