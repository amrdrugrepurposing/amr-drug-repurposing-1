"""Build and record the recommended experimental candidate for each pathogen.

The candidate design is read from the paired comparison, not chosen here: the
variant it names as best is refitted, saved under models/experimental/ with its
own experimental version and SHA-256, and written into an experimental manifest
alongside its provenance.

    ./.venv/Scripts/python.exe -m scripts.experiments.save_candidates

These artifacts are not registered in `model_versions`, are not referenced by
the update worker's manifest, and score nothing on the website. Promotion needs
independent scientific review and owner approval.
"""

from __future__ import annotations

import json
import platform
import sys
from typing import Any

import joblib
import numpy as np
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV

from src.db import utcnow
from src.ml.models import predict_proba
from src.ml.registry import library_versions

from .common import (
    EXPERIMENTAL_DIR,
    PATHOGENS,
    RESULTS_DIR,
    connect,
    full_metrics,
    load_bundle,
    load_splits,
    sha256_of,
    verify_production_artifacts,
    write_result,
)
from .calibrate import _fit_1d_calibrator

# Experimental versions are numbered from 1 and carry the design in the name, so
# an artifact can never be mistaken for a production version such as RF-mrsa-v4.
VERSION_SUFFIX = "exp1"


def _recommendation(pathogen: str) -> str | None:
    data = json.loads((RESULTS_DIR / "comparison.json").read_text(encoding="utf-8"))
    entry = data["pathogens"].get(pathogen, {})
    return entry.get("recommendation", {}).get("best")


def _build(variant: str, estimator, splits):
    """Refit the named variant and return (fitted object, how it was fitted)."""
    design, method = variant.split("_", 1)
    if design == "C":
        X = np.vstack([splits.train.X, splits.validation.X])
        y = np.concatenate([splits.train.y, splits.validation.y])
        model = CalibratedClassifierCV(clone(estimator), method=method, cv=5)
        model.fit(X, y)
        return model, {
            "design": "C_internal_cv",
            "calibration_method": method,
            "fitted_on": "train + validation (the production fitting data)",
            "calibration": "5-fold internal cross-validation",
            "scores": "the fitted object outputs calibrated probabilities directly",
        }
    if design == "B":
        model = clone(estimator)
        model.fit(splits.train.X, splits.train.y)
        val_prob = predict_proba(model, splits.validation.X)
        # The mapping is stored beside the estimator: applying it is required.
        return (model, val_prob), {
            "design": "B_honest_holdout",
            "calibration_method": method,
            "fitted_on": "train split only",
            "calibration": "fitted on the untouched validation split",
            "scores": "the estimator's score must be passed through the stored calibration map",
        }
    raise ValueError(f"cannot rebuild variant {variant}")


def main() -> int:
    checksums = verify_production_artifacts()
    if not checksums["all_match"]:
        print("STOP: a production artifact does not match the manifest checksum.")
        return 1

    conn = connect()
    EXPERIMENTAL_DIR.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, Any] = {
        "about": (
            "Experimental calibrated candidates from the Task 003 local refinement. NOT production. "
            "Not registered in model_versions, not referenced by the update worker, and not used "
            "for any score on the website. Promotion requires independent scientific review and "
            "owner approval."
        ),
        "generated_at": utcnow(),
        "environment": {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "libraries": library_versions(),
        },
        "candidates": {},
    }

    for pathogen in PATHOGENS:
        variant = _recommendation(pathogen)
        if not variant:
            manifest["candidates"][pathogen] = {
                "error": "the comparison names no candidate meeting both conditions"
            }
            print(f"{pathogen}: no qualifying candidate, nothing saved")
            continue

        splits = load_splits(conn, pathogen)
        bundle = load_bundle(splits.model_version)
        estimator = bundle["model"]
        built, how = _build(variant, estimator, splits)

        version = f"RFCAL-{pathogen}-{VERSION_SUFFIX}"
        path = EXPERIMENTAL_DIR / f"{version}.joblib"

        if isinstance(built, tuple):
            model, val_prob = built
            test_prob = _fit_1d_calibrator(
                how["calibration_method"],
                val_prob,
                splits.validation.y,
                predict_proba(model, splits.test.X),
            )
            payload = {
                "model": model,
                "calibration_fit_scores": val_prob,
                "calibration_fit_labels": splits.validation.y,
            }
        else:
            model = built
            test_prob = predict_proba(model, splits.test.X)
            payload = {"model": model}

        joblib.dump(
            {
                "about": (
                    "Experimental calibrated candidate. Not production, not registered, "
                    "not used by any published score."
                ),
                "model_version": version,
                "status": "EXPERIMENTAL",
                "baseline_model_version": splits.model_version,
                "pathogen_key": pathogen,
                "dataset_version": splits.dataset_version,
                "feature_version": bundle.get("feature_version"),
                "n_features": bundle.get("n_features"),
                "variant": variant,
                "how_it_was_fitted": how,
                "created_at": utcnow(),
                "library_versions": library_versions(),
                **payload,
            },
            path,
        )

        metrics = full_metrics(splits.test.y, test_prob)
        manifest["candidates"][pathogen] = {
            "model_version": version,
            "status": "EXPERIMENTAL",
            "variant": variant,
            "baseline_model_version": splits.model_version,
            "dataset_version": splits.dataset_version,
            "feature_version": bundle.get("feature_version"),
            "random_seed": 42,
            "file": path.name,
            "sha256": sha256_of(path),
            "bytes": path.stat().st_size,
            "how_it_was_fitted": how,
            "test_metrics": {
                "n": metrics["n"],
                "roc_auc": metrics["roc_auc"],
                "pr_auc": metrics["pr_auc"],
                "pr_auc_normalized": metrics["pr_auc_normalized"],
                "brier_score": metrics["brier_score"],
                "ece": metrics["calibration"]["ece"],
                "mce": metrics["calibration"]["mce"],
            },
            "review_status": "NOT REVIEWED: requires independent scientific review",
            "intended_use": (
                "Local research only: measuring whether calibration of the existing classifiers "
                "can be improved on the frozen dataset. Not for scoring medicines shown to readers."
            ),
            "known_limitations": [
                "Validation remains internal: a scaffold-split hold-out of the same ChEMBL literature.",
                "The calibration map is fitted on literature compounds whose active share is 53 to 80 "
                "per cent, far from the approved-medicine population the site screens, so calibrated "
                "output does not transfer to that population.",
                "No external, prospective or laboratory validation exists.",
                "Resistance-phenotype coverage is unchanged: the model describes the species.",
                "No per-prediction explanation is produced.",
            ],
        }
        print(f"{pathogen}: saved {version} ({variant}) ECE={metrics['calibration']['ece']:.4f}")

    path = write_result("experimental_manifest.json", manifest)
    print(f"\nwritten: {path.relative_to(path.parents[3])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
