"""Training-data quality review for the frozen dataset version.

Extends the pipeline's own pre-training audit with the checks Task 003 asks
for and the pipeline does not store: conflicting labels on one compound,
structure and scaffold leakage across the split, overlap between the training
set and the approved medicines the site screens, and the class balance of each
split.

    ./.venv/Scripts/python.exe -m scripts.experiments.data_quality

Read-only. No label definition is changed and no record is removed: the script
reports what is there.
"""

from __future__ import annotations

import sys
from typing import Any

from src.config import load_config
from src.db import utcnow
from src.ml.dataset import data_quality_audit

from .common import PATHOGENS, connect, write_result


def _dataset_version(conn) -> str:
    row = conn.execute(
        "SELECT DISTINCT dataset_version FROM model_versions WHERE status = 'ACTIVE'"
    ).fetchall()
    if len(row) != 1:
        raise RuntimeError(f"expected one active dataset version, found {len(row)}")
    return row[0]["dataset_version"]


def _conflicting_labels(conn, pathogen: str) -> dict[str, Any]:
    """Compounds whose individual measurements disagree on the label.

    These are not errors. A compound measured active in one assay and inactive
    in another is real, and the pipeline resolves it by aggregating pActivity
    before thresholding. The count matters because it bounds how much label
    noise the aggregation is hiding.
    """
    rows = conn.execute(
        """
        SELECT molecule_id,
               COUNT(*) AS n_records,
               MIN(label) AS min_label,
               MAX(label) AS max_label,
               MIN(pactivity) AS min_pactivity,
               MAX(pactivity) AS max_pactivity
        FROM bioactivity
        WHERE pathogen_key = ? AND label IS NOT NULL AND pactivity IS NOT NULL
        GROUP BY molecule_id
        HAVING MIN(label) <> MAX(label)
        """,
        (pathogen,),
    ).fetchall()
    total = conn.execute(
        "SELECT COUNT(DISTINCT molecule_id) FROM bioactivity "
        "WHERE pathogen_key = ? AND label IS NOT NULL AND pactivity IS NOT NULL",
        (pathogen,),
    ).fetchone()[0]
    spreads = [float(r["max_pactivity"]) - float(r["min_pactivity"]) for r in rows]
    return {
        "compounds_with_conflicting_measurements": len(rows),
        "compounds_with_measurements": int(total or 0),
        "share": (len(rows) / total) if total else None,
        "max_pactivity_spread": max(spreads) if spreads else None,
        "median_pactivity_spread": (
            sorted(spreads)[len(spreads) // 2] if spreads else None
        ),
        "resolution": "pActivity aggregated per compound before thresholding (configured aggregation)",
    }


def _split_leakage(conn, dataset_version: str, pathogen: str) -> dict[str, Any]:
    """Identical structures or shared scaffolds on both sides of the split."""
    rows = conn.execute(
        """
        SELECT dm.molecule_id, dm.split, dm.scaffold, m.canonical_smiles
        FROM dataset_members dm
        JOIN molecules m ON m.molecule_id = dm.molecule_id
        WHERE dm.dataset_version = ? AND dm.pathogen_key = ? AND dm.split IS NOT NULL
        """,
        (dataset_version, pathogen),
    ).fetchall()

    by_split: dict[str, dict[str, set]] = {}
    for row in rows:
        entry = by_split.setdefault(row["split"], {"smiles": set(), "scaffolds": set(), "ids": set()})
        entry["ids"].add(row["molecule_id"])
        if row["canonical_smiles"]:
            entry["smiles"].add(row["canonical_smiles"])
        if row["scaffold"]:
            entry["scaffolds"].add(row["scaffold"])

    def overlap(a: str, b: str, key: str) -> int:
        if a not in by_split or b not in by_split:
            return 0
        return len(by_split[a][key] & by_split[b][key])

    pairs = (("train", "test"), ("train", "validation"), ("validation", "test"))
    return {
        "identical_structure_overlap": {
            f"{a}_vs_{b}": overlap(a, b, "smiles") for a, b in pairs
        },
        "molecule_id_overlap": {f"{a}_vs_{b}": overlap(a, b, "ids") for a, b in pairs},
        "shared_scaffold_overlap": {
            f"{a}_vs_{b}": overlap(a, b, "scaffolds") for a, b in pairs
        },
        "note": (
            "The split is scaffold-based, so shared scaffolds should be zero or near zero. "
            "Identical-structure overlap is the leakage that would inflate the test metrics."
        ),
    }


def _screened_overlap(conn, dataset_version: str, pathogen: str) -> dict[str, Any]:
    """Approved medicines that are also in this pathogen's training data.

    A score for one of these compounds is recall of a label the model was
    fitted on, not a prediction about an unseen molecule, and the site has to
    say so.
    """
    row = conn.execute(
        """
        SELECT
          (SELECT COUNT(*) FROM predictions p
            JOIN model_versions mv ON mv.model_version = p.model_version
           WHERE mv.status = 'ACTIVE' AND mv.pathogen_key = ?) AS scored,
          (SELECT COUNT(*) FROM predictions p
            JOIN model_versions mv ON mv.model_version = p.model_version
            JOIN dataset_members dm
              ON dm.molecule_id = p.molecule_id
             AND dm.pathogen_key = mv.pathogen_key
             AND dm.dataset_version = ?
           WHERE mv.status = 'ACTIVE' AND mv.pathogen_key = ? AND dm.split IS NOT NULL) AS in_training
        """,
        (pathogen, dataset_version, pathogen),
    ).fetchone()
    scored = int(row["scored"] or 0)
    in_training = int(row["in_training"] or 0)
    return {
        "scored_molecules": scored,
        "also_in_dataset": in_training,
        "share": (in_training / scored) if scored else None,
    }


def _split_balance(conn, dataset_version: str, pathogen: str) -> dict[str, Any]:
    rows = conn.execute(
        """
        SELECT split,
               COUNT(*) AS n,
               SUM(label) AS actives,
               SUM(CASE WHEN pactivity IS NULL THEN 1 ELSE 0 END) AS missing_pactivity,
               SUM(CASE WHEN scaffold IS NULL OR scaffold = '' THEN 1 ELSE 0 END) AS missing_scaffold
        FROM dataset_members
        WHERE dataset_version = ? AND pathogen_key = ?
        GROUP BY split
        """,
        (dataset_version, pathogen),
    ).fetchall()
    out: dict[str, Any] = {}
    for row in rows:
        name = row["split"] or "unassigned"
        n = int(row["n"])
        actives = int(row["actives"] or 0)
        out[name] = {
            "n": n,
            "actives": actives,
            "inactives": n - actives,
            "active_share": actives / n if n else None,
            "missing_pactivity": int(row["missing_pactivity"] or 0),
            "missing_scaffold": int(row["missing_scaffold"] or 0),
        }
    return out


def main() -> int:
    conn = connect()
    cfg = load_config()
    dataset_version = _dataset_version(conn)

    report: dict[str, Any] = {
        "about": (
            "Training-data quality review of the dataset version behind the four production "
            "models. Read-only: no label definition was changed and no record was removed."
        ),
        "generated_at": utcnow(),
        "dataset_version": dataset_version,
        "pipeline_audit": data_quality_audit(conn, cfg),
        "per_pathogen": {},
    }

    for pathogen in PATHOGENS:
        report["per_pathogen"][pathogen] = {
            "split_balance": _split_balance(conn, dataset_version, pathogen),
            "conflicting_labels": _conflicting_labels(conn, pathogen),
            "split_leakage": _split_leakage(conn, dataset_version, pathogen),
            "screened_medicine_overlap": _screened_overlap(conn, dataset_version, pathogen),
        }

    leakage_found = any(
        count > 0
        for entry in report["per_pathogen"].values()
        for count in entry["split_leakage"]["identical_structure_overlap"].values()
    )
    report["findings"] = {
        "identical_structure_leakage_across_splits": leakage_found,
        "all_splits_have_both_classes": all(
            split["actives"] > 0 and split["inactives"] > 0
            for entry in report["per_pathogen"].values()
            for name, split in entry["split_balance"].items()
            if name != "unassigned"
        ),
    }

    path = write_result("data_quality.json", report)
    print(f"written: {path.relative_to(path.parents[3])}")
    print(f"dataset version: {dataset_version}")
    for pathogen, entry in report["per_pathogen"].items():
        conflict = entry["conflicting_labels"]
        overlap = entry["screened_medicine_overlap"]
        leak = entry["split_leakage"]["identical_structure_overlap"]["train_vs_test"]
        print(
            f"  {pathogen:<12} conflicting={conflict['compounds_with_conflicting_measurements']:<4} "
            f"train/test identical-structure leakage={leak:<3} "
            f"screened-in-training={overlap['also_in_dataset']}/{overlap['scored_molecules']}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
