"""Evaluate the saved ML models and print a detailed performance summary."""

from __future__ import annotations

import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = PROJECT_ROOT / "backend" / "ml_models"
METADATA_PATH = MODELS_DIR / "model_metadata.json"


def main() -> None:
    if not METADATA_PATH.is_file():
        raise FileNotFoundError(
            f"Metadata file not found at {METADATA_PATH}. Run ml_training/train_model.py first."
        )

    with METADATA_PATH.open("r", encoding="utf-8") as f:
        meta = json.load(f)

    ds = meta["dataset"]
    print("=" * 72)
    print("STUDENT STRESS LEVEL PREDICTION SYSTEM — MODEL EVALUATION REPORT")
    print("=" * 72)
    print(f"Dataset          : {ds['filename']} ({ds['total_records']} records)")
    print(f"Features         : {ds['feature_count']} ({ds['numeric_feature_count']} numeric, {ds['categorical_feature_count']} categorical)")
    print(f"Target Column    : {ds['target_column']}")
    print(f"Target Classes   : {ds['target_classes']}")
    print(f"Class Dist.      : {ds['class_distribution']}")
    print(f"Imbalance Ratio  : {ds['imbalance_ratio']} (balanced weights: {ds['class_balancing_used']})")
    print(f"Train / Test     : {ds['train_records']} / {ds['test_records']}")
    print(f"Selected Model   : {meta['selected_model']}")
    print("-" * 72)
    print(f"{'Model':<30} {'Accuracy':>9} {'Prec(W)':>9} {'Rec(W)':>9} {'F1(M)':>9}")
    print("-" * 72)
    for row in meta["model_comparison"]:
        print(
            f"{row['model_name']:<30} "
            f"{row['accuracy']*100:>8.2f}% "
            f"{row['precision_weighted']*100:>8.2f}% "
            f"{row['recall_weighted']*100:>8.2f}% "
            f"{row['f1_macro']*100:>8.2f}%"
        )
    print("-" * 72)

    selected = next(r for r in meta["model_comparison"] if r["model_name"] == meta["selected_model"])
    print(f"\nConfusion Matrix ({selected['model_name']}):")
    for row in selected["confusion_matrix"]:
        print("  ", row)

    print("\nPer-class Metrics:")
    for label in ds["target_classes"]:
        metrics = selected["classification_report"].get(label, {})
        print(
            f"  Class '{label}': "
            f"precision={metrics.get('precision', 0):.4f}, "
            f"recall={metrics.get('recall', 0):.4f}, "
            f"f1-score={metrics.get('f1-score', 0):.4f}, "
            f"support={int(metrics.get('support', 0))}"
        )


if __name__ == "__main__":
    main()
