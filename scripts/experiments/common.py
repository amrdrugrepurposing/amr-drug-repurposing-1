"""Shared loading and metric helpers for the local model experiments.

The production split is not re-derived here. It is read back from
``dataset_members`` for the dataset version each production model was trained
on, so an experiment scores exactly the molecules the production model was
evaluated on and the comparison is like for like.
"""

from __future__ import annotations

import hashlib
import json
import sqlite3
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.chemistry.fingerprints import fingerprint_from_blob  # noqa: E402
from src.ml.evaluate import calibration_bins, evaluate_predictions  # noqa: E402

DB_PATH = PROJECT_ROOT / "data" / "amr.sqlite"
MODELS_DIR = PROJECT_ROOT / "models"
EXPERIMENTAL_DIR = MODELS_DIR / "experimental"
RESULTS_DIR = PROJECT_ROOT / "docs" / "reports" / "experiments"
MANIFEST_PATH = PROJECT_ROOT / "src" / "updater" / "model_manifest.json"

PATHOGENS = ("mrsa", "ecoli", "kpneumoniae", "mtb")


@dataclass
class SplitData:
    """One split of one pathogen: features, labels and molecule identities."""

    name: str
    molecule_ids: list[str]
    X: np.ndarray
    y: np.ndarray

    @property
    def n(self) -> int:
        return int(self.y.size)


@dataclass
class PathogenSplits:
    pathogen_key: str
    model_version: str
    dataset_version: str
    train: SplitData
    validation: SplitData
    test: SplitData


def connect(read_only: bool = True) -> sqlite3.Connection:
    """Open the research database. Read-only by default, on purpose."""
    uri = f"file:{DB_PATH.as_posix()}?mode=ro" if read_only else DB_PATH.as_posix()
    conn = sqlite3.connect(uri, uri=read_only)
    conn.row_factory = sqlite3.Row
    return conn


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def active_models(conn: sqlite3.Connection) -> dict[str, sqlite3.Row]:
    """The ACTIVE production model row for each pathogen, keyed by pathogen."""
    rows = conn.execute(
        "SELECT * FROM model_versions WHERE status = 'ACTIVE'"
    ).fetchall()
    return {row["pathogen_key"]: row for row in rows}


def verify_production_artifacts() -> dict[str, Any]:
    """Check every production artifact against the worker manifest checksum.

    A mismatch means the artifact on disk is not the one the manifest and the
    audit describe, which invalidates every comparison made against it, so the
    caller is expected to stop rather than carry on.
    """
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    out: dict[str, Any] = {"manifest": str(MANIFEST_PATH.relative_to(PROJECT_ROOT)), "models": {}}
    for pathogen, entry in manifest["models"].items():
        path = MODELS_DIR / entry["file"]
        actual = sha256_of(path) if path.exists() else None
        out["models"][pathogen] = {
            "model_version": entry["model_version"],
            "file": entry["file"],
            "expected_sha256": entry["sha256"],
            "actual_sha256": actual,
            "bytes": path.stat().st_size if path.exists() else None,
            "matches": actual == entry["sha256"],
        }
    out["all_match"] = all(m["matches"] for m in out["models"].values())
    return out


def load_splits(conn: sqlite3.Connection, pathogen_key: str, n_bits: int = 1024) -> PathogenSplits:
    """Rebuild the exact train/validation/test matrices for one pathogen."""
    model = conn.execute(
        "SELECT model_version, dataset_version FROM model_versions "
        "WHERE status = 'ACTIVE' AND pathogen_key = ?",
        (pathogen_key,),
    ).fetchone()
    if model is None:
        raise RuntimeError(f"no ACTIVE model for {pathogen_key}")

    rows = conn.execute(
        """
        SELECT dm.molecule_id, dm.label, dm.split, m.fingerprint
        FROM dataset_members dm
        JOIN molecules m ON m.molecule_id = dm.molecule_id
        WHERE dm.dataset_version = ?
          AND dm.pathogen_key = ?
          AND dm.split IS NOT NULL
          AND m.fingerprint IS NOT NULL
        ORDER BY dm.molecule_id
        """,
        (model["dataset_version"], pathogen_key),
    ).fetchall()
    if not rows:
        raise RuntimeError(f"no split membership stored for {pathogen_key}")

    buckets: dict[str, dict[str, list]] = {
        name: {"ids": [], "X": [], "y": []} for name in ("train", "validation", "test")
    }
    for row in rows:
        bucket = buckets.get(row["split"])
        if bucket is None:
            continue
        bucket["ids"].append(row["molecule_id"])
        bucket["X"].append(fingerprint_from_blob(row["fingerprint"], n_bits))
        bucket["y"].append(int(row["label"]))

    def build(name: str) -> SplitData:
        bucket = buckets[name]
        X = np.vstack(bucket["X"]) if bucket["X"] else np.zeros((0, n_bits), dtype=np.uint8)
        return SplitData(
            name=name,
            molecule_ids=list(bucket["ids"]),
            X=X,
            y=np.asarray(bucket["y"], dtype=int),
        )

    return PathogenSplits(
        pathogen_key=pathogen_key,
        model_version=model["model_version"],
        dataset_version=model["dataset_version"],
        train=build("train"),
        validation=build("validation"),
        test=build("test"),
    )


def load_bundle(model_version: str) -> dict[str, Any]:
    """Load a production artifact bundle (estimator plus its provenance)."""
    return joblib.load(MODELS_DIR / f"{model_version}.joblib")


def expected_calibration_error(
    y_true: np.ndarray, y_prob: np.ndarray, n_bins: int = 10
) -> dict[str, Any]:
    """Expected and maximum calibration error over equal-width bins.

    ECE is the count-weighted mean gap between the mean predicted score and the
    observed active rate in each bin; MCE is the largest single gap. Both are
    computed here rather than read from a stored metric, because no calibration
    metric is stored by the training pipeline.
    """
    bins = calibration_bins(y_true, y_prob, n_bins=n_bins)
    total = sum(b["count"] for b in bins)
    if not total:
        return {"ece": None, "mce": None, "n_bins_used": 0, "bins": []}
    gaps = [abs(b["mean_predicted"] - b["observed_frequency"]) for b in bins]
    weights = [b["count"] / total for b in bins]
    return {
        "ece": float(sum(g * w for g, w in zip(gaps, weights))),
        "mce": float(max(gaps)),
        "n_bins_used": len(bins),
        "bins": bins,
    }


def bootstrap_ci(
    y_true: np.ndarray,
    y_prob: np.ndarray,
    statistic,
    *,
    n_resamples: int = 1000,
    seed: int = 42,
    alpha: float = 0.05,
) -> dict[str, Any]:
    """Percentile bootstrap interval for one metric, resampling observations.

    Reported so that a difference between two models can be read against the
    uncertainty of each estimate instead of as an exact number.
    """
    y_true = np.asarray(y_true, dtype=int)
    y_prob = np.asarray(y_prob, dtype=float)
    if y_true.size == 0:
        return {"point": None, "lower": None, "upper": None, "n_resamples": 0}

    rng = np.random.default_rng(seed)
    values: list[float] = []
    for _ in range(n_resamples):
        idx = rng.integers(0, y_true.size, y_true.size)
        sample_true = y_true[idx]
        if len(set(sample_true.tolist())) < 2:
            continue
        try:
            values.append(float(statistic(sample_true, y_prob[idx])))
        except Exception:
            continue

    point: float | None
    try:
        point = float(statistic(y_true, y_prob))
    except Exception:
        point = None

    if not values:
        return {"point": point, "lower": None, "upper": None, "n_resamples": 0}
    arr = np.asarray(values, dtype=float)
    return {
        "point": point,
        "lower": float(np.quantile(arr, alpha / 2)),
        "upper": float(np.quantile(arr, 1 - alpha / 2)),
        "n_resamples": int(arr.size),
    }


def full_metrics(
    y_true: np.ndarray, y_prob: np.ndarray, *, threshold: float = 0.5, with_ci: bool = True
) -> dict[str, Any]:
    """The project metric set plus calibration error and bootstrap intervals."""
    from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score

    metrics = evaluate_predictions(y_true, y_prob, threshold=threshold)
    metrics["calibration"] = expected_calibration_error(y_true, y_prob)
    if with_ci:
        metrics["confidence_intervals"] = {
            "roc_auc": bootstrap_ci(y_true, y_prob, roc_auc_score),
            "pr_auc": bootstrap_ci(y_true, y_prob, average_precision_score),
            "brier_score": bootstrap_ci(y_true, y_prob, brier_score_loss),
            "ece": bootstrap_ci(
                y_true,
                y_prob,
                lambda t, p: expected_calibration_error(t, p)["ece"],
            ),
        }
    return metrics


def write_result(name: str, payload: dict[str, Any]) -> Path:
    """Write one experiment result as JSON and return its path."""
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    path = RESULTS_DIR / name
    path.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return path
