"""Calibration experiment for the four production classifiers.

The audit found that the production scores rank well but are not calibrated
probabilities. This experiment tests whether calibration can be improved
without damaging ranking, and on what evidence.

The production models were refit on TRAIN+VALIDATION before their final test
evaluation, so the validation split is in-sample for them. Fitting a calibrator
on that split would read optimistically. Three variants are therefore run and
reported separately:

  A  in_sample_validation   Production estimator, calibrator fitted on the
                            validation split. Reported only to show what the
                            naive approach yields; the calibrator is fitted on
                            data the estimator already saw, so it is NOT a
                            candidate for promotion.
  B  honest_holdout         Estimator refitted on TRAIN only with the
                            production hyperparameters, calibrator fitted on
                            the untouched VALIDATION split. Out-of-sample for
                            both stages. This is the candidate design.
  C  internal_cv            CalibratedClassifierCV with 5-fold internal
                            cross-validation over TRAIN+VALIDATION, matching
                            the production fitting data.

Every variant is scored once on the TEST split, which no variant is fitted on.

    ./.venv/Scripts/python.exe -m scripts.experiments.calibrate
    ./.venv/Scripts/python.exe -m scripts.experiments.calibrate --pathogen mrsa

Writes JSON under docs/reports/experiments/ and calibrated artifacts under
models/experimental/. Nothing is registered, promoted or written to the
production database.
"""

from __future__ import annotations

import argparse
import json
import platform
import sys
from typing import Any

import joblib
import numpy as np
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import log_loss

from src.db import utcnow
from src.ml.models import predict_proba
from src.ml.registry import library_versions

from .common import (
    EXPERIMENTAL_DIR,
    RESULTS_DIR,
    PATHOGENS,
    connect,
    full_metrics,
    load_bundle,
    load_splits,
    sha256_of,
    verify_production_artifacts,
    write_result,
)

METHODS = ("isotonic", "sigmoid")


def _log_loss(y_true: np.ndarray, y_prob: np.ndarray) -> float | None:
    try:
        return float(log_loss(y_true, np.clip(y_prob, 1e-12, 1 - 1e-12), labels=[0, 1]))
    except Exception:
        return None


def _summary(y_true: np.ndarray, y_prob: np.ndarray, *, with_ci: bool = True) -> dict[str, Any]:
    metrics = full_metrics(y_true, y_prob, with_ci=with_ci)
    metrics["log_loss"] = _log_loss(y_true, y_prob)
    return metrics


def _variant_a(estimator, splits, probs: dict[str, np.ndarray]) -> dict[str, Any]:
    """Calibrator fitted on the validation split, production estimator kept."""
    out: dict[str, Any] = {}
    val_prob = predict_proba(estimator, splits.validation.X)
    test_prob = predict_proba(estimator, splits.test.X)
    for method in METHODS:
        mapped = _fit_1d_calibrator(method, val_prob, splits.validation.y, test_prob)
        probs[f"A_{method}"] = mapped
        out[method] = {
            "test_metrics": _summary(splits.test.y, mapped),
            "calibrator_fitted_on": "validation (in-sample for this estimator)",
        }
    return out


def _fit_1d_calibrator(
    method: str, scores_fit: np.ndarray, y_fit: np.ndarray, scores_apply: np.ndarray
) -> np.ndarray:
    """Fit a one-dimensional calibration map on scores and apply it."""
    if method == "isotonic":
        from sklearn.isotonic import IsotonicRegression

        mapper = IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0)
        mapper.fit(scores_fit, y_fit)
        return np.asarray(mapper.predict(scores_apply), dtype=float)
    if method == "sigmoid":
        from sklearn.linear_model import LogisticRegression

        mapper = LogisticRegression(C=1e10, solver="lbfgs")
        mapper.fit(scores_fit.reshape(-1, 1), y_fit)
        return np.asarray(mapper.predict_proba(scores_apply.reshape(-1, 1))[:, 1], dtype=float)
    raise ValueError(f"unknown calibration method: {method}")


def _variant_b(estimator, splits, probs: dict[str, np.ndarray], *, save_prefix: str | None) -> dict[str, Any]:
    """Refit on TRAIN only, calibrate on the untouched VALIDATION split."""
    refit = clone(estimator)
    refit.fit(splits.train.X, splits.train.y)

    val_prob = predict_proba(refit, splits.validation.X)
    test_prob = predict_proba(refit, splits.test.X)

    probs["B_uncalibrated"] = test_prob
    out: dict[str, Any] = {
        "uncalibrated": {
            "test_metrics": _summary(splits.test.y, test_prob),
            "validation_metrics": _summary(splits.validation.y, val_prob, with_ci=False),
            "note": "Estimator refitted on TRAIN only, so it sees less data than production.",
        }
    }
    for method in METHODS:
        mapped = _fit_1d_calibrator(method, val_prob, splits.validation.y, test_prob)
        probs[f"B_{method}"] = mapped
        entry: dict[str, Any] = {
            "test_metrics": _summary(splits.test.y, mapped),
            "calibrator_fitted_on": "validation (out-of-sample for this estimator)",
        }
        if save_prefix:
            EXPERIMENTAL_DIR.mkdir(parents=True, exist_ok=True)
            path = EXPERIMENTAL_DIR / f"{save_prefix}-{method}.joblib"
            joblib.dump(
                {
                    "about": (
                        "Experimental calibrated classifier from the Task 003 calibration "
                        "experiment. Not registered, not promoted, not production."
                    ),
                    "model": refit,
                    "calibration_method": method,
                    "calibration_fitted_on": "validation split",
                    "fitted_on": "train split only",
                    "pathogen_key": splits.pathogen_key,
                    "baseline_model_version": splits.model_version,
                    "dataset_version": splits.dataset_version,
                    "feature_version": "morgan-r2-1024-v1",
                    "created_at": utcnow(),
                    "library_versions": library_versions(),
                },
                path,
            )
            entry["artifact"] = {
                "path": str(path.relative_to(path.parents[2])),
                "sha256": sha256_of(path),
                "bytes": path.stat().st_size,
            }
        out[method] = entry
    return out


def _variant_c(estimator, splits, probs: dict[str, np.ndarray]) -> dict[str, Any]:
    """Internally cross-validated calibration over the production fitting data."""
    X = np.vstack([splits.train.X, splits.validation.X])
    y = np.concatenate([splits.train.y, splits.validation.y])

    out: dict[str, Any] = {}
    for method in METHODS:
        calibrated = CalibratedClassifierCV(clone(estimator), method=method, cv=5)
        calibrated.fit(X, y)
        test_prob = predict_proba(calibrated, splits.test.X)
        probs[f"C_{method}"] = test_prob
        out[method] = {
            "test_metrics": _summary(splits.test.y, test_prob),
            "calibrator_fitted_on": "5-fold internal cross-validation over train+validation",
        }
    return out


def run_pathogen(conn, pathogen: str, *, save_artifacts: bool) -> dict[str, Any]:
    splits = load_splits(conn, pathogen)
    bundle = load_bundle(splits.model_version)
    estimator = bundle["model"]

    production_test_prob = predict_proba(estimator, splits.test.X)
    probs: dict[str, np.ndarray] = {"production": production_test_prob}
    result: dict[str, Any] = {
        "pathogen_key": pathogen,
        "baseline_model_version": splits.model_version,
        "dataset_version": splits.dataset_version,
        "hyperparameters": {
            key: (value if isinstance(value, (int, float, str, bool, type(None))) else str(value))
            for key, value in estimator.get_params().items()
        },
        "split_sizes": {
            "train": splits.train.n,
            "validation": splits.validation.n,
            "test": splits.test.n,
        },
        "production_baseline": {
            "test_metrics": _summary(splits.test.y, production_test_prob),
            "fitted_on": "train + validation",
        },
        "variants": {
            "A_in_sample_validation": _variant_a(estimator, splits, probs),
            "B_honest_holdout": _variant_b(
                estimator,
                splits,
                probs,
                save_prefix=f"EXP-{pathogen}-calibrated" if save_artifacts else None,
            ),
            "C_internal_cv": _variant_c(estimator, splits, probs),
        },
    }

    # Per-molecule test scores for every variant, so a later comparison can be
    # paired on the same molecules instead of comparing two interval estimates.
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(
        RESULTS_DIR / f"test_scores_{pathogen}.npz",
        y_true=splits.test.y,
        molecule_ids=np.asarray(splits.test.molecule_ids, dtype=object),
        **probs,
    )
    result["test_scores_file"] = f"test_scores_{pathogen}.npz"
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pathogen", choices=PATHOGENS, help="run one pathogen only")
    parser.add_argument(
        "--no-artifacts", action="store_true", help="do not write experimental artifacts"
    )
    args = parser.parse_args()

    checksums = verify_production_artifacts()
    if not checksums["all_match"]:
        print("STOP: a production artifact does not match the manifest checksum.")
        return 1

    conn = connect()
    targets = (args.pathogen,) if args.pathogen else PATHOGENS

    payload: dict[str, Any] = {
        "about": (
            "Calibration experiment on the four production classifiers. Variant A is in-sample "
            "for the production estimator and is reported for contrast only. Variant B is the "
            "out-of-sample candidate design. No model was registered or promoted."
        ),
        "generated_at": utcnow(),
        "environment": {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "libraries": library_versions(),
        },
        "artifact_verification": checksums,
        "random_seed": 42,
        "bootstrap_resamples": 1000,
        "pathogens": {},
    }

    for pathogen in targets:
        print(f"running {pathogen} ...", flush=True)
        payload["pathogens"][pathogen] = run_pathogen(
            conn, pathogen, save_artifacts=not args.no_artifacts
        )

    name = (
        f"calibration_{args.pathogen}.json" if args.pathogen else "calibration.json"
    )
    path = write_result(name, payload)
    print(f"\nwritten: {path.relative_to(path.parents[3])}")

    header = f"{'pathogen':<12} {'variant':<28} {'ROC-AUC':>8} {'Brier':>8} {'ECE':>8} {'logloss':>8}"
    print(header)
    print("-" * len(header))
    for pathogen, entry in payload["pathogens"].items():
        base = entry["production_baseline"]["test_metrics"]
        print(
            f"{pathogen:<12} {'production (uncalibrated)':<28} {base['roc_auc']:>8.4f} "
            f"{base['brier_score']:>8.4f} {base['calibration']['ece']:>8.4f} "
            f"{base['log_loss']:>8.4f}"
        )
        for variant, methods in entry["variants"].items():
            for method, data in methods.items():
                metrics = data["test_metrics"]
                print(
                    f"{'':<12} {variant.split('_', 1)[0] + ' ' + method:<28} "
                    f"{metrics['roc_auc']:>8.4f} {metrics['brier_score']:>8.4f} "
                    f"{metrics['calibration']['ece']:>8.4f} {metrics['log_loss']:>8.4f}"
                )
    return 0


if __name__ == "__main__":
    sys.exit(main())
