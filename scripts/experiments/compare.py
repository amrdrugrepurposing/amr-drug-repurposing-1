"""Paired comparison of each experimental variant against production.

Two separate confidence intervals that overlap do not settle whether one model
is better than another. This compares the variants on the same test molecules
and bootstraps the *difference*, which is the question actually being asked.

    ./.venv/Scripts/python.exe -m scripts.experiments.compare

Reads the per-molecule scores saved by the calibration experiment. Produces no
model and changes nothing.
"""

from __future__ import annotations

import sys
from typing import Any

import numpy as np
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score

from src.db import utcnow

from .common import PATHOGENS, RESULTS_DIR, expected_calibration_error, write_result

# Variant A fits its calibrator on data the production estimator was trained on,
# so it cannot be promoted and is excluded from the ranking.
EXCLUDED = ("A_isotonic", "A_sigmoid")


def _metric(name: str):
    if name == "roc_auc":
        return roc_auc_score
    if name == "pr_auc":
        return average_precision_score
    if name == "brier":
        return brier_score_loss
    if name == "ece":
        return lambda t, p: expected_calibration_error(t, p)["ece"]
    raise ValueError(name)


def paired_difference(
    y_true: np.ndarray,
    baseline: np.ndarray,
    candidate: np.ndarray,
    metric: str,
    *,
    n_resamples: int = 2000,
    seed: int = 42,
) -> dict[str, Any]:
    """Bootstrap the candidate-minus-baseline difference on paired molecules.

    ``significant`` means the 95% interval of the difference excludes zero: on
    this test set, in this direction, the difference is not explained by which
    molecules happened to land in the split.
    """
    fn = _metric(metric)
    base_point = float(fn(y_true, baseline))
    cand_point = float(fn(y_true, candidate))

    rng = np.random.default_rng(seed)
    diffs: list[float] = []
    for _ in range(n_resamples):
        idx = rng.integers(0, y_true.size, y_true.size)
        sample_true = y_true[idx]
        if len(set(sample_true.tolist())) < 2:
            continue
        try:
            diffs.append(float(fn(sample_true, candidate[idx]) - fn(sample_true, baseline[idx])))
        except Exception:
            continue

    if not diffs:
        return {
            "baseline": base_point,
            "candidate": cand_point,
            "difference": cand_point - base_point,
            "ci_lower": None,
            "ci_upper": None,
            "significant": None,
        }

    arr = np.asarray(diffs, dtype=float)
    lower = float(np.quantile(arr, 0.025))
    upper = float(np.quantile(arr, 0.975))
    return {
        "baseline": base_point,
        "candidate": cand_point,
        "difference": cand_point - base_point,
        "ci_lower": lower,
        "ci_upper": upper,
        "n_resamples": int(arr.size),
        "significant": bool(lower > 0 or upper < 0),
    }


def main() -> int:
    payload: dict[str, Any] = {
        "about": (
            "Paired bootstrap comparison of every experimental variant against the production "
            "model, on the same test molecules. Variant A is excluded from promotion ranking "
            "because its calibrator is fitted on data the production estimator saw."
        ),
        "generated_at": utcnow(),
        "n_resamples": 2000,
        "seed": 42,
        "pathogens": {},
    }

    rows: list[str] = []
    for pathogen in PATHOGENS:
        path = RESULTS_DIR / f"test_scores_{pathogen}.npz"
        if not path.exists():
            payload["pathogens"][pathogen] = {"error": f"missing {path.name}"}
            continue
        data = np.load(path, allow_pickle=True)
        y_true = data["y_true"].astype(int)
        baseline = data["production"].astype(float)

        entry: dict[str, Any] = {"n_test": int(y_true.size), "variants": {}}
        for key in data.files:
            if key in ("y_true", "molecule_ids", "production"):
                continue
            candidate = data[key].astype(float)
            entry["variants"][key] = {
                metric: paired_difference(y_true, baseline, candidate, metric)
                for metric in ("roc_auc", "pr_auc", "brier", "ece")
            }
            entry["variants"][key]["promotable"] = key not in EXCLUDED

        # Rank promotable variants: calibration must improve significantly and
        # ranking must not fall significantly.
        promotable = {
            key: value for key, value in entry["variants"].items() if value["promotable"]
        }
        qualified = {
            key: value
            for key, value in promotable.items()
            if value["ece"]["significant"] and value["ece"]["difference"] < 0
            and not (value["roc_auc"]["significant"] and value["roc_auc"]["difference"] < 0)
        }
        best = (
            min(qualified.items(), key=lambda item: item[1]["ece"]["candidate"])
            if qualified
            else None
        )
        entry["recommendation"] = {
            "candidates_meeting_both_conditions": sorted(qualified),
            "best": best[0] if best else None,
            "basis": (
                "calibration error improved with a 95% paired interval excluding zero, and "
                "ranking did not fall significantly"
            ),
        }
        payload["pathogens"][pathogen] = entry

        for key, value in entry["variants"].items():
            ece = value["ece"]
            roc = value["roc_auc"]
            rows.append(
                f"| {pathogen} | {key} | {ece['baseline']:.4f} | {ece['candidate']:.4f} | "
                f"{ece['difference']:+.4f} | {ece['ci_lower']:+.4f} to {ece['ci_upper']:+.4f} | "
                f"{'yes' if ece['significant'] else 'no'} | {roc['difference']:+.4f} | "
                f"{'yes' if roc['significant'] else 'no'} | "
                f"{'yes' if value['promotable'] else 'no (in-sample)'} |"
            )

    path = write_result("comparison.json", payload)
    print(f"written: {path.relative_to(path.parents[3])}\n")
    print(
        "| Pathogen | Variant | ECE production | ECE candidate | ECE change | ECE 95% CI of change "
        "| ECE change significant | ROC-AUC change | ROC change significant | Promotable |"
    )
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for row in rows:
        print(row)
    print()
    for pathogen, entry in payload["pathogens"].items():
        if "recommendation" in entry:
            print(f"{pathogen}: best promotable candidate = {entry['recommendation']['best']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
