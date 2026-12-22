"""Train and compare ML models for the Student Stress Level Prediction System.

Reads the actual CSV dataset headers and target column without inventing or
renaming dataset columns. Saves a complete reusable preprocessing + model
pipeline using Joblib into ``backend/ml_models/``.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import matplotlib
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

matplotlib.use("Agg")
import matplotlib.pyplot as plt

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = PROJECT_ROOT / "backend" / "ml_models"

KNOWN_TARGETS = [
    "Which type of stress do you primarily experience?",
    "stress_level",
]

# Human-readable labels & section assignments keyed by exact original column name.
# Original column names are ALWAYS preserved for training, validation, and prediction.
FEATURE_DISPLAY_MAP: dict[str, dict[str, str]] = {
    "anxiety_level": {
        "label": "How would you rate your current anxiety level?",
        "section": "Mental & Emotional Well-Being",
        "description": "Self-reported anxiety score on the dataset scale.",
    },
    "self_esteem": {
        "label": "How would you rate your self-esteem?",
        "section": "Mental & Emotional Well-Being",
        "description": "Higher values represent stronger self-esteem on the dataset scale.",
    },
    "mental_health_history": {
        "label": "Do you have a history of mental health challenges?",
        "section": "Mental & Emotional Well-Being",
        "description": "Binary indicator from the dataset (0 = No, 1 = Yes).",
    },
    "depression": {
        "label": "How strongly have you experienced feelings of depression?",
        "section": "Mental & Emotional Well-Being",
        "description": "Self-reported score on the dataset scale.",
    },
    "headache": {
        "label": "How frequently do you experience headaches?",
        "section": "Physical Health & Sleep",
        "description": "Frequency rating on the dataset scale.",
    },
    "blood_pressure": {
        "label": "What is your blood pressure level category?",
        "section": "Physical Health & Sleep",
        "description": "Categorical rating recorded in the dataset (1 to 3).",
    },
    "sleep_quality": {
        "label": "How would you rate your overall sleep quality?",
        "section": "Physical Health & Sleep",
        "description": "Quality rating on the dataset scale.",
    },
    "breathing_problem": {
        "label": "How frequently do you experience breathing problems?",
        "section": "Physical Health & Sleep",
        "description": "Frequency rating on the dataset scale.",
    },
    "noise_level": {
        "label": "How high is the noise level in your living/study environment?",
        "section": "Environment & Basic Needs",
        "description": "Environmental noise rating on the dataset scale.",
    },
    "living_conditions": {
        "label": "How comfortable are your current living conditions?",
        "section": "Environment & Basic Needs",
        "description": "Living environment rating on the dataset scale.",
    },
    "safety": {
        "label": "How safe do you feel in your daily environment?",
        "section": "Environment & Basic Needs",
        "description": "Perceived safety rating on the dataset scale.",
    },
    "basic_needs": {
        "label": "How well are your basic daily needs being met?",
        "section": "Environment & Basic Needs",
        "description": "Basic needs fulfillment rating on the dataset scale.",
    },
    "academic_performance": {
        "label": "How would you rate your recent academic performance?",
        "section": "Academic Factors",
        "description": "Academic performance rating on the dataset scale.",
    },
    "study_load": {
        "label": "How heavy is your current study load?",
        "section": "Academic Factors",
        "description": "Workload intensity rating on the dataset scale.",
    },
    "teacher_student_relationship": {
        "label": "How supportive is your teacher-student relationship?",
        "section": "Academic Factors",
        "description": "Relationship quality rating on the dataset scale.",
    },
    "future_career_concerns": {
        "label": "How concerned are you about your future career?",
        "section": "Academic Factors",
        "description": "Concern level rating on the dataset scale.",
    },
    "social_support": {
        "label": "How much social support do you receive?",
        "section": "Social & Campus Life",
        "description": "Social support rating on the dataset scale.",
    },
    "peer_pressure": {
        "label": "How much peer pressure do you experience?",
        "section": "Social & Campus Life",
        "description": "Peer pressure rating on the dataset scale.",
    },
    "extracurricular_activities": {
        "label": "How involved/burdened are you with extracurricular activities?",
        "section": "Social & Campus Life",
        "description": "Extracurricular level rating on the dataset scale.",
    },
    "bullying": {
        "label": "To what extent have you experienced bullying?",
        "section": "Social & Campus Life",
        "description": "Bullying experience rating on the dataset scale.",
    },
}


def resolve_dataset_path() -> Path:
    """Locate the dataset CSV file without silently fabricating data."""
    env_path = os.getenv("DATASET_PATH")
    candidates: list[Path] = []
    if env_path:
        p = Path(env_path)
        candidates.append(p if p.is_absolute() else PROJECT_ROOT / p)

    candidates.extend(
        [
            PROJECT_ROOT / "dataset" / "Stress_Dataset.csv",
            PROJECT_ROOT / "dataset" / "StressLevelDataset.csv",
            PROJECT_ROOT / "StressLevelDataset.csv",
        ]
    )

    for candidate in candidates:
        if candidate.is_file():
            return candidate

    searched = "\n  - ".join(str(c) for c in candidates)
    raise FileNotFoundError(
        "No dataset CSV file found. Searched paths:\n  - " + searched
    )


def detect_target_column(df: pd.DataFrame) -> str:
    for col in KNOWN_TARGETS:
        if col in df.columns:
            return col
    return str(df.columns[-1])


def infer_section(col_name: str, index: int, total: int) -> str:
    if col_name in FEATURE_DISPLAY_MAP:
        return FEATURE_DISPLAY_MAP[col_name]["section"]
    lower = col_name.lower()
    if any(k in lower for k in ("gender", "age")):
        return "Student Information"
    if any(k in lower for k in ("sleep", "headache", "heartbeat", "illness", "weight", "health")):
        return "Physical Health & Symptoms"
    if any(k in lower for k in ("anxiety", "sad", "irritab", "lonely", "concentration", "confidence", "stress")):
        return "Mental & Emotional Well-Being"
    if any(k in lower for k in ("academic", "professor", "instructor", "attendance", "study", "extracurricular")):
        return "Academic Factors"
    if any(k in lower for k in ("hostel", "home", "work", "leisure", "peer", "relationship", "social")):
        return "Environment & Social Life"
    chunk = max(1, (total + 3) // 4)
    return f"Section {(index // chunk) + 1}"


def build_feature_schema(df: pd.DataFrame, feature_cols: list[str]) -> list[dict[str, Any]]:
    schema: list[dict[str, Any]] = []
    for idx, col in enumerate(feature_cols):
        series = df[col]
        display = FEATURE_DISPLAY_MAP.get(col, {})
        label = display.get("label") or col.replace("_", " ").strip().capitalize()
        description = display.get("description", "")
        section = infer_section(col, idx, len(feature_cols))

        if pd.api.types.is_numeric_dtype(series):
            non_null = series.dropna()
            min_val = float(non_null.min())
            max_val = float(non_null.max())
            unique_vals = sorted(non_null.unique().tolist())
            is_int = bool(np.all(np.isclose(non_null, np.round(non_null))))
            if is_int:
                unique_vals = [int(round(v)) for v in unique_vals]
                min_val_out: int | float = int(round(min_val))
                max_val_out: int | float = int(round(max_val))
            else:
                min_val_out = round(min_val, 3)
                max_val_out = round(max_val, 3)

            if len(unique_vals) <= 6 and is_int:
                input_type = "radio"
            elif len(unique_vals) <= 35 and is_int:
                input_type = "slider"
            else:
                input_type = "number"

            schema.append(
                {
                    "name": col,
                    "label": label,
                    "description": description,
                    "section": section,
                    "dtype": "int" if is_int else "float",
                    "input_type": input_type,
                    "required": True,
                    "min": min_val_out,
                    "max": max_val_out,
                    "step": 1 if is_int else 0.1,
                    "options": unique_vals if len(unique_vals) <= 10 else None,
                    "default": int(round(float(non_null.median()))) if is_int else round(float(non_null.median()), 2),
                }
            )
        else:
            categories = sorted(series.dropna().astype(str).unique().tolist())
            schema.append(
                {
                    "name": col,
                    "label": label,
                    "description": description,
                    "section": section,
                    "dtype": "category",
                    "input_type": "radio" if len(categories) <= 4 else "select",
                    "required": True,
                    "options": categories,
                    "default": categories[0] if categories else "",
                }
            )
    return schema


def build_preprocessor(numeric_features: list[str], categorical_features: list[str]) -> ColumnTransformer:
    transformers: list[tuple[str, Any, list[str]]] = []
    if numeric_features:
        num_pipe = Pipeline(
            steps=[
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler()),
            ]
        )
        transformers.append(("num", num_pipe, numeric_features))

    if categorical_features:
        cat_pipe = Pipeline(
            steps=[
                ("imputer", SimpleImputer(strategy="most_frequent")),
                ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
            ]
        )
        transformers.append(("cat", cat_pipe, categorical_features))

    return ColumnTransformer(transformers=transformers, remainder="drop")


def save_comparison_chart(results: list[dict[str, Any]], output_path: Path) -> None:
    names = [r["model_name"] for r in results]
    accuracies = [r["accuracy"] * 100 for r in results]
    f1_scores = [r["f1_macro"] * 100 for r in results]

    x = np.arange(len(names))
    width = 0.35

    fig, ax = plt.subplots(figsize=(9, 5.2))
    bars1 = ax.bar(x - width / 2, accuracies, width, label="Accuracy (%)", color="#0D9488")
    bars2 = ax.bar(x + width / 2, f1_scores, width, label="Macro F1-Score (%)", color="#6366F1")

    ax.set_ylabel("Score (%)")
    ax.set_title("Model Performance Comparison")
    ax.set_xticks(x)
    ax.set_xticklabels(names, rotation=12, ha="right")
    ax.set_ylim(0, 108)
    ax.legend()
    ax.grid(axis="y", linestyle="--", alpha=0.4)

    for bar in list(bars1) + list(bars2):
        h = bar.get_height()
        ax.annotate(
            f"{h:.1f}%",
            xy=(bar.get_x() + bar.get_width() / 2, h),
            xytext=(0, 3),
            textcoords="offset points",
            ha="center",
            va="bottom",
            fontsize=8,
        )

    fig.tight_layout()
    fig.savefig(output_path, dpi=150)
    plt.close(fig)


def save_confusion_matrix_chart(
    cm: list[list[int]],
    class_labels: list[str],
    model_name: str,
    output_path: Path,
) -> None:
    fig, ax = plt.subplots(figsize=(6.5, 5.2))
    sns.heatmap(
        np.array(cm),
        annot=True,
        fmt="d",
        cmap="Blues",
        xticklabels=class_labels,
        yticklabels=class_labels,
        ax=ax,
    )
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    ax.set_title(f"Confusion Matrix — {model_name}")
    fig.tight_layout()
    fig.savefig(output_path, dpi=150)
    plt.close(fig)


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    dataset_path = resolve_dataset_path()
    print(f"Loading dataset: {dataset_path}")

    df = pd.read_csv(dataset_path)
    df.columns = [str(c).strip() for c in df.columns]

    # Basic data cleaning: drop fully empty rows & exact duplicate rows only if reported
    initial_rows = len(df)
    df = df.dropna(how="all")
    missing_before = {col: int(cnt) for col, cnt in df.isna().sum().items() if int(cnt) > 0}

    target_col = detect_target_column(df)
    df = df.dropna(subset=[target_col]).reset_index(drop=True)
    feature_cols = [c for c in df.columns if c != target_col]

    print(f"Rows: {len(df)} (initial: {initial_rows}) | Features: {len(feature_cols)} | Target: {target_col!r}")

    X = df[feature_cols].copy()
    y_raw = df[target_col].copy()

    # Preserve exact target mapping from the dataset without assuming semantic meanings
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y_raw.astype(str))
    raw_classes = [str(c) for c in label_encoder.classes_]
    target_mapping = {str(idx): raw_label for idx, raw_label in enumerate(raw_classes)}

    class_counts = {
        raw_label: int(np.sum(y_raw.astype(str) == raw_label)) for raw_label in raw_classes
    }
    max_cnt = max(class_counts.values())
    min_cnt = min(class_counts.values())
    imbalance_ratio = round(max_cnt / max(min_cnt, 1), 3)
    use_balanced_weights = imbalance_ratio > 1.2
    class_weight = "balanced" if use_balanced_weights else None

    print(f"Class distribution: {class_counts} | Imbalance ratio: {imbalance_ratio} | class_weight={class_weight}")

    numeric_features = [c for c in feature_cols if pd.api.types.is_numeric_dtype(X[c])]
    categorical_features = [c for c in feature_cols if c not in numeric_features]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=0.2,
        random_state=42,
        stratify=y_encoded,
    )

    models: dict[str, Any] = {
        "Logistic Regression": LogisticRegression(
            max_iter=2000,
            random_state=42,
            class_weight=class_weight,
        ),
        "Decision Tree": DecisionTreeClassifier(
            random_state=42,
            class_weight=class_weight,
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=200,
            random_state=42,
            class_weight=class_weight,
        ),
        "Support Vector Machine (SVM)": SVC(
            kernel="rbf",
            probability=True,
            random_state=42,
            class_weight=class_weight,
        ),
    }

    results: list[dict[str, Any]] = []
    trained_pipelines: dict[str, Pipeline] = {}

    for name, estimator in models.items():
        preprocessor = build_preprocessor(numeric_features, categorical_features)
        pipeline = Pipeline(steps=[("preprocessor", preprocessor), ("classifier", estimator)])
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)

        acc = float(accuracy_score(y_test, y_pred))
        prec_w = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
        rec_w = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
        f1_w = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))
        prec_m = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
        rec_m = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
        f1_m = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
        cm = confusion_matrix(y_test, y_pred).tolist()
        report = classification_report(
            y_test,
            y_pred,
            target_names=raw_classes,
            output_dict=True,
            zero_division=0,
        )

        trained_pipelines[name] = pipeline
        results.append(
            {
                "model_name": name,
                "accuracy": round(acc, 4),
                "precision_weighted": round(prec_w, 4),
                "recall_weighted": round(rec_w, 4),
                "f1_weighted": round(f1_w, 4),
                "precision_macro": round(prec_m, 4),
                "recall_macro": round(rec_m, 4),
                "f1_macro": round(f1_m, 4),
                "confusion_matrix": cm,
                "classification_report": report,
            }
        )
        print(
            f"  {name:<30} Acc={acc*100:6.2f}%  Prec={prec_w*100:6.2f}%  "
            f"Rec={rec_w*100:6.2f}%  F1(macro)={f1_m*100:6.2f}%"
        )

    # Save Support Vector Machine (SVM) as the active pipeline as requested,
    # while reporting independent evaluation metrics for all four algorithms.
    preferred_name = "Support Vector Machine (SVM)"
    selected_result = next(r for r in results if r["model_name"] == preferred_name)

    selected_name = selected_result["model_name"]
    selected_pipeline = trained_pipelines[selected_name]
    print(f"\nSelected model saved for inference: {selected_name} (Acc={selected_result['accuracy']*100:.2f}%)")

    # Save reusable pipeline & label encoder
    pipeline_path = MODELS_DIR / "stress_pipeline.joblib"
    encoder_path = MODELS_DIR / "label_encoder.joblib"
    joblib.dump(selected_pipeline, pipeline_path)
    joblib.dump(label_encoder, encoder_path)

    # Also save all trained models for reference / comparison
    joblib.dump(trained_pipelines, MODELS_DIR / "all_models.joblib")

    # Save charts
    save_comparison_chart(results, MODELS_DIR / "accuracy_comparison.png")
    save_confusion_matrix_chart(
        selected_result["confusion_matrix"],
        raw_classes,
        selected_name,
        MODELS_DIR / "confusion_matrix_best.png",
    )

    feature_schema = build_feature_schema(df, feature_cols)
    metadata = {
        "project_name": "Student Stress Level Prediction System",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "filename": dataset_path.name,
            "path": str(dataset_path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
            "total_records": int(len(df)),
            "train_records": int(len(X_train)),
            "test_records": int(len(X_test)),
            "feature_count": int(len(feature_cols)),
            "numeric_feature_count": int(len(numeric_features)),
            "categorical_feature_count": int(len(categorical_features)),
            "missing_values_before_imputation": missing_before,
            "target_column": target_col,
            "target_classes": raw_classes,
            "target_mapping": target_mapping,
            "target_label_note": (
                "Target class labels are preserved directly from the raw CSV column "
                f"'{target_col}'. No unverified clinical text labels are assumed."
            ),
            "class_distribution": class_counts,
            "imbalance_ratio": imbalance_ratio,
            "class_balancing_used": use_balanced_weights,
        },
        "feature_order": feature_cols,
        "numeric_features": numeric_features,
        "categorical_features": categorical_features,
        "feature_schema": feature_schema,
        "selected_model": selected_name,
        "selected_model_metrics": {
            "accuracy": selected_result["accuracy"],
            "precision_weighted": selected_result["precision_weighted"],
            "recall_weighted": selected_result["recall_weighted"],
            "f1_weighted": selected_result["f1_weighted"],
            "precision_macro": selected_result["precision_macro"],
            "recall_macro": selected_result["recall_macro"],
            "f1_macro": selected_result["f1_macro"],
        },
        "model_comparison": results,
    }

    metadata_path = MODELS_DIR / "model_metadata.json"
    with metadata_path.open("w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"Saved pipeline to {pipeline_path}")
    print(f"Saved label encoder to {encoder_path}")
    print(f"Saved metadata to {metadata_path}")


if __name__ == "__main__":
    main()
