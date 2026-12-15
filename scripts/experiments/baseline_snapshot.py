"""Freeze and re-verify the production model baseline.

Run this before any experiment. It records what the production models are, that
the artifacts on disk are the ones the manifest describes, and that scoring
them today reproduces the metrics stored in the registry at training time. The
result is the reference every experiment is compared against.

    ./.venv/Scripts/python.exe -m scripts.experiments.baseline_snapshot

Read-only: it opens the database read-only and writes one JSON file under
docs/reports/experiments/.
"""

from __future__ import annotations

import json
import platform
import sys
from typing import Any

import numpy as np

from src.db import utcnow
from src.ml.models import predict_proba
from src.ml.registry import library_versions

from .common import (
    PATHOGENS,
    active_models,
    connect,
    full_metrics,
    load_bundle,
    load_splits,
    verify_production_artifacts,
    write_result,
)

# Stored metrics were written by a different library build at training time, so
# an exact float match is not required. A gap this size would still be far
# smaller than any difference an experiment could claim as an improvement.
REPRODUCIBILITY_TOLERANCE = 1e-6


def _stored_test_metrics(row) -> dict[str, Any]:
    raw = row["metrics_json"]
    if not raw:
        return {}
    metrics = json.loads(raw)
    return metrics.get("test", metrics) if isinstance(metrics, dict) else {}


def main() -> int:
    checksums = verify_production_artifacts()
    if not checksums["all_match"]:
        print("STOP: a production artifact does not match the manifest checksum.")
        print(json.dumps(checksums, indent=2))
        return 1

    conn = connect()
    rows = active_models(conn)
    snapshot: dict[str, Any] = {
        "about": (
            "Production baseline for the Task 003 local model refinement. Records artifact "
            "checksums, registry provenance and a re-scored test evaluation of each production "
            "model. No production record was modified."
        ),
        "recorded_at": utcnow(),
        "environment": {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "libraries": library_versions(),
        },
        "artifact_verification": checksums,
        "models": {},
    }

    for pathogen in PATHOGENS:
        row = rows.get(pathogen)
        if row is None:
            snapshot["models"][pathogen] = {"error": "no ACTIVE model in the registry"}
            continue

        splits = load_splits(conn, pathogen)
        bundle = load_bundle(row["model_version"])
        estimator = bundle["model"]
        y_prob = predict_proba(estimator, splits.test.X)
        rescored = full_metrics(splits.test.y, y_prob)
        stored = _stored_test_metrics(row)

        comparison: dict[str, Any] = {}
        for metric in ("roc_auc", "pr_auc", "brier_score", "accuracy", "f1", "balanced_accuracy"):
            stored_value = stored.get(metric)
            new_value = rescored.get(metric)
            if stored_value is None or new_value is None:
                comparison[metric] = {
                    "stored": stored_value,
                    "rescored": new_value,
                    "reproduced": None,
                }
                continue
            delta = abs(float(stored_value) - float(new_value))
            comparison[metric] = {
                "stored": float(stored_value),
                "rescored": float(new_value),
                "absolute_difference": delta,
                "reproduced": delta <= REPRODUCIBILITY_TOLERANCE,
            }

        validation_prob = predict_proba(estimator, splits.validation.X)

        snapshot["models"][pathogen] = {
            "model_version": row["model_version"],
            "model_type": row["model_type"],
            "status": row["status"],
            "dataset_version": row["dataset_version"],
            "feature_version": row["feature_version"],
            "split_method": row["split_method"],
            "random_seed": row["random_seed"],
            "training_date": row["training_date"],
            "validation_method": row["validation_method"],
            "library_versions_at_training": json.loads(row["library_versions"] or "{}"),
            "split_sizes": {
                "train": splits.train.n,
                "validation": splits.validation.n,
                "test": splits.test.n,
            },
            "class_balance": {
                "train_active_share": float(splits.train.y.mean()),
                "validation_active_share": float(splits.validation.y.mean()),
                "test_active_share": float(splits.test.y.mean()),
            },
            "rescored_test_metrics": rescored,
            "rescored_validation_metrics": full_metrics(
                splits.validation.y, validation_prob, with_ci=False
            ),
            "stored_vs_rescored": comparison,
            "score_distribution_test": {
                "min": float(np.min(y_prob)),
                "median": float(np.median(y_prob)),
                "max": float(np.max(y_prob)),
                "share_above_0.5": float(np.mean(y_prob >= 0.5)),
            },
        }

    reproduced = [
        entry["reproduced"]
        for model in snapshot["models"].values()
        for entry in model.get("stored_vs_rescored", {}).values()
        if entry.get("reproduced") is not None
    ]
    snapshot["reproducibility"] = {
        "tolerance": REPRODUCIBILITY_TOLERANCE,
        "metrics_compared": len(reproduced),
        "metrics_reproduced": int(sum(1 for value in reproduced if value)),
        "all_reproduced": bool(reproduced) and all(reproduced),
    }

    path = write_result("baseline_snapshot.json", snapshot)
    print(f"baseline written: {path.relative_to(path.parents[3])}")
    print(f"artifacts verified: {checksums['all_match']}")
    print(
        "stored metrics reproduced: "
        f"{snapshot['reproducibility']['metrics_reproduced']}"
        f"/{snapshot['reproducibility']['metrics_compared']}"
    )
    for pathogen, entry in snapshot["models"].items():
        if "error" in entry:
            print(f"  {pathogen}: {entry['error']}")
            continue
        test = entry["rescored_test_metrics"]
        print(
            f"  {entry['model_version']:<20} n={test['n']:<5} "
            f"ROC-AUC={test['roc_auc']:.4f} Brier={test['brier_score']:.4f} "
            f"ECE={test['calibration']['ece']:.4f}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
