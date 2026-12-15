"""Turn the experiment JSON into the markdown tables used in the reports.

Keeps the reports and the stored results in step: every number in the
comparison and calibration reports is printed from here rather than typed.

    ./.venv/Scripts/python.exe -m scripts.experiments.summarize
    ./.venv/Scripts/python.exe -m scripts.experiments.summarize --what baseline
"""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any

from .common import RESULTS_DIR

VARIANT_LABELS = {
    "A_in_sample_validation": "A in-sample",
    "B_honest_holdout": "B honest hold-out",
    "C_internal_cv": "C internal CV",
}


def _fmt(value: Any, digits: int = 4) -> str:
    if value is None:
        return "not available"
    return f"{value:.{digits}f}"


def _ci(entry: dict[str, Any] | None, digits: int = 4) -> str:
    if not entry or entry.get("lower") is None:
        return "not available"
    return f"{entry['lower']:.{digits}f} to {entry['upper']:.{digits}f}"


def baseline_table() -> None:
    data = json.loads((RESULTS_DIR / "baseline_snapshot.json").read_text(encoding="utf-8"))
    print("### Production baseline, re-scored today\n")
    print(
        "| Model | Test n | Active share | ROC-AUC | ROC-AUC 95% CI | PR-AUC | Brier | ECE | "
        "Stored metrics reproduced |"
    )
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for entry in data["models"].values():
        if "error" in entry:
            continue
        test = entry["rescored_test_metrics"]
        ci = test.get("confidence_intervals", {})
        reproduced = all(
            item["reproduced"]
            for item in entry["stored_vs_rescored"].values()
            if item["reproduced"] is not None
        )
        print(
            f"| {entry['model_version']} | {test['n']:,} | "
            f"{test['positive_prevalence'] * 100:.1f}% | {_fmt(test['roc_auc'])} | "
            f"{_ci(ci.get('roc_auc'))} | {_fmt(test['pr_auc'])} | "
            f"{_fmt(test['brier_score'])} | {_fmt(test['calibration']['ece'])} | "
            f"{'yes' if reproduced else 'no'} |"
        )
    repro = data["reproducibility"]
    print(
        f"\nReproducibility: {repro['metrics_reproduced']} of {repro['metrics_compared']} stored "
        f"metrics reproduced within {repro['tolerance']}."
    )


def calibration_table() -> None:
    data = json.loads((RESULTS_DIR / "calibration.json").read_text(encoding="utf-8"))
    print("### Calibration experiment, test split\n")
    print(
        "| Pathogen | Model under test | ROC-AUC | Brier | ECE | ECE 95% CI | Log loss | "
        "Calibrator fitted on |"
    )
    print("| --- | --- | --- | --- | --- | --- | --- | --- |")
    for pathogen, entry in data["pathogens"].items():
        base = entry["production_baseline"]["test_metrics"]
        print(
            f"| {pathogen} | production {entry['baseline_model_version']} (uncalibrated) | "
            f"{_fmt(base['roc_auc'])} | {_fmt(base['brier_score'])} | "
            f"{_fmt(base['calibration']['ece'])} | "
            f"{_ci(base.get('confidence_intervals', {}).get('ece'))} | "
            f"{_fmt(base['log_loss'])} | not calibrated |"
        )
        for variant, methods in entry["variants"].items():
            for method, payload in methods.items():
                metrics = payload["test_metrics"]
                label = f"{VARIANT_LABELS.get(variant, variant)} · {method}"
                print(
                    f"| {pathogen} | {label} | {_fmt(metrics['roc_auc'])} | "
                    f"{_fmt(metrics['brier_score'])} | {_fmt(metrics['calibration']['ece'])} | "
                    f"{_ci(metrics.get('confidence_intervals', {}).get('ece'))} | "
                    f"{_fmt(metrics['log_loss'])} | "
                    f"{payload.get('calibrator_fitted_on', 'not recorded')} |"
                )
    print()


def best_candidates() -> None:
    """Rank the promotable variants per pathogen on calibration, then ranking.

    Variant A is excluded: its calibrator is fitted on data the estimator was
    trained on, so its numbers are optimistic by construction.
    """
    data = json.loads((RESULTS_DIR / "calibration.json").read_text(encoding="utf-8"))
    print("### Best promotable candidate per pathogen\n")
    print(
        "| Pathogen | Candidate | ECE (production) | ECE (candidate) | Brier change | "
        "ROC-AUC change | Verdict |"
    )
    print("| --- | --- | --- | --- | --- | --- | --- |")
    for pathogen, entry in data["pathogens"].items():
        base = entry["production_baseline"]["test_metrics"]
        options: list[tuple[str, dict[str, Any]]] = []
        for variant, methods in entry["variants"].items():
            if variant == "A_in_sample_validation":
                continue
            for method, payload in methods.items():
                if method == "uncalibrated":
                    continue
                options.append((f"{VARIANT_LABELS.get(variant, variant)} · {method}", payload))
        if not options:
            continue
        label, payload = min(
            options, key=lambda item: item[1]["test_metrics"]["calibration"]["ece"]
        )
        metrics = payload["test_metrics"]
        d_brier = metrics["brier_score"] - base["brier_score"]
        d_roc = metrics["roc_auc"] - base["roc_auc"]
        base_ci = base.get("confidence_intervals", {}).get("ece", {})
        cand_ece = metrics["calibration"]["ece"]
        # A candidate only counts as a credible calibration gain if its point
        # estimate falls outside the production interval; otherwise the
        # difference is within the noise of this test set.
        outside = (
            base_ci.get("lower") is not None and cand_ece < base_ci["lower"]
        )
        if not outside:
            verdict = "calibration gain not separable from test-set noise"
        elif d_roc <= -0.01:
            verdict = "calibration improved, but ranking fell by more than 0.01 ROC-AUC"
        else:
            verdict = "calibration improved beyond the production interval, ranking held"
        print(
            f"| {pathogen} | {label} | {_fmt(base['calibration']['ece'])} | {_fmt(cand_ece)} | "
            f"{d_brier:+.4f} | {d_roc:+.4f} | {verdict} |"
        )
    print()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--what",
        choices=("all", "baseline", "calibration", "candidates"),
        default="all",
    )
    args = parser.parse_args()
    if args.what in ("all", "baseline"):
        baseline_table()
        print()
    if args.what in ("all", "calibration"):
        calibration_table()
    if args.what in ("all", "candidates"):
        best_candidates()
    return 0


if __name__ == "__main__":
    sys.exit(main())
