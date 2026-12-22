# Codebase map

Every file that matters in this project, what it does, and where the data sits.
Written for someone opening the repository for the first time, or coming back to
it after a gap.

Line counts are from 2026-09-21 and are there to signal weight, not to be kept
exact.

---

## Orientation

| You want to… | Start at |
| --- | --- |
| Run the whole thing | `README.md`, then `python -m src.pipeline.run` |
| Understand the pipeline | `docs/architecture/SYSTEM_ARCHITECTURE.md` |
| Understand how a compound becomes active/inactive | `docs/research/LABELING.md` |
| Know what the system does **not** establish | `docs/research/LIMITATIONS.md` |
| Change what the website says in words | `web/src/lib/content.ts` |
| Change what the website queries | `web/src/lib/queries/` |
| Add or edit a page | `web/src/app/` (App Router) |
| Add a model card page | `web/src/app/models/[version]/` |
| Change a loading or not-found state | `web/src/app/*/loading.tsx`, `web/src/app/not-found.tsx`, `web/src/components/primitives/Skeleton.tsx` |
| Change the overview's field of medicines | `web/src/components/story/LibraryField.tsx` (drawing), `getLibraryField()` in `web/src/lib/queries/repurposing.ts` (data), `web/src/app/api/library/route.ts` |
| Read the retired Future Vision page | `docs/history/future-vision-page/` (removed from the site in Task 003F; plans stay in `docs/product/`) |
| Change the credits page (people, sources, software, journey) | `web/src/lib/credits.ts` (content, sourced) + `web/src/app/credits/page.tsx` |
| Change an ink title card or its drawing | `web/src/components/story/InkCard.tsx` |
| Change what `/docking` does when docking ops are off | `web/src/proxy.ts` (pages: branded 404; API: plain 404) |
| Test the Research Explorer's keyboard and race behaviour | `web/tests/explorer.test.mjs` (`npm run test:explorer`, needs a running site and Chrome) |
| Change how a docking run is explained | `web/src/components/evidence/StructuralEvidence.tsx` (`DockingProvenance`) |
| Change a scientific display rule | `web/src/lib/science.ts` (+ `web/tests/science.test.mjs`) |
| Change thresholds, paths, model settings | `configs/config.yaml` |
| Change docking targets | `configs/targets.yaml` |

---

## Documentation

| File | Lines | What it is |
| --- | ---: | --- |
| `docs/history/CONTEXT.md` | 2,245 | The original build specification — what was asked for, including the scientific-honesty rules the code enforces. |
| `README.md` | — | Install, run, pipeline stages, website, tests. |
| `docs/architecture/SYSTEM_ARCHITECTURE.md` | 237 | Data flow through the six pipeline stages, and the database schema. |
| `docs/research/LABELING.md` | 178 | pActivity, the active/inactive thresholds, the excluded ambiguous band, censored relations. |
| `docs/research/LIMITATIONS.md` | 228 | Every limit worth stating: species vs resistant phenotype, docking rigidity, trial-history caveats. |
| `docs/architecture/CODEBASE_MAP.md` | — | This file. |
| `docs/architecture/WEBSITE_UI_HANDOFF.md` | — | The website UI specification it was built from. |
| `docs/engineering/` | — | Development setup, environment variables, testing strategy. |
| `docs/infrastructure/` | — | Docker workers, batch docking, update worker, deployment, security. |
| `docs/product/` | — | Product overview, roadmap, PRDs. |
| `docs/reports/` | — | Initialization and cleanup reports, technical debt register. |
| `docs/history/` | — | Handover, original specification and completion report. Historical; not current state. |
| `docs/history/FINAL_COMPLETION_REPORT.md` | — | What was completed and verified on 2026-09-21, with the source of every number. |
| `AMR_Drug_Repurposing.pptx` | 10 slides | The product source of truth, separate from docs/history/CONTEXT.md. Slide 7 is the case study, slide 8 the future roadmap. |

---

## `src/` — the backend

The website reads what the pipeline wrote (via Supabase); it never computes.

### Foundation

| File | Lines | Responsibility |
| --- | ---: | --- |
| `src/config.py` | 189 | Loads `configs/*.yaml`, resolves paths, exposes typed accessors. |
| `src/db.py` | 502 | Schema creation, migrations, connection handling, every table definition. |
| `src/logging_utils.py` | 55 | Structured logging shared by every stage. |

### Ingestion — `src/ingestion/`

| File | Lines | Responsibility |
| --- | ---: | --- |
| `http.py` | 107 | Retrying HTTP with backoff, user-agent handling, response validation. |
| `chembl.py` | 151 | ChEMBL bioactivity and molecule records for the four target organisms. |
| `orange_book.py` | 291 | FDA Orange Book download and parse. Needs a browser user-agent; the CDN 404s otherwise, so the zip magic bytes are checked. |
| `classification.py` | ~360 | Existing use and anti-infective status: WHO ATC codes and approved indications from ChEMBL, FDA pharmacologic classes from openFDA labels. `classify()` is the documented rule (`RULE_TEXT`) that decides "already an antibacterial". |

### Chemistry — `src/chemistry/`

| File | Lines | Responsibility |
| --- | ---: | --- |
| `standardize.py` | 184 | SMILES cleanup, salt stripping, tautomer handling, InChIKey generation. |
| `fingerprints.py` | 77 | 1024-bit Morgan fingerprints (radius 2), packed to 128-byte blobs. |
| `descriptors.py` | 103 | Molecular weight, logP, Lipinski, rotatable bonds, TPSA. |
| `depict.py` | 44 | 2D structure SVG for the dashboard. |

### Machine learning — `src/ml/`

| File | Lines | Responsibility |
| --- | ---: | --- |
| `labeling.py` | 200 | pActivity conversion, active ≥ 5.0 / inactive ≤ 4.0, ambiguous band excluded, censored `>` and `<` relations. |
| `splits.py` | 250 | Bemis-Murcko scaffold-aware train/validation/test splitting, with minority-class protection that refuses to drain a donor partition. |
| `dataset.py` | 387 | Assembles versioned datasets and records their membership. |
| `models.py` | 252 | Model zoo: random forest, extra trees, hist gradient boosting, logistic regression. |
| `train.py` | 392 | Training loop, hyper-parameter selection **on validation only**. |
| `evaluate.py` | 211 | ROC-AUC, PR-AUC, prevalence-adjusted PR-AUC, calibration, curves. |
| `registry.py` | 281 | ACTIVE / CANDIDATE / ARCHIVED / REJECTED lifecycle, promotion margin, absolute floors. `comparison_metric()` is prevalence-adjusted PR-AUC. |
| `sanity.py` | 270 | Leakage checks, class-balance checks, resistance-phenotype coverage warnings. |
| `predict.py` | 281 | Scores molecules with the ACTIVE model and stores provenance. |

### Docking — `src/docking/`

| File | Lines | Responsibility |
| --- | ---: | --- |
| `receptor.py` | 270 | PDB fetch and preparation. Binding site derived from the structure (`site_mode: ligand` or `residues`), never hard-coded. Handles altlocs and broken residues, and fails loudly if the damage is inside the pocket. |
| `ligand.py` | 78 | Meeko ligand preparation, plus the flexibility guard (max 10 rotatable bonds, 60 heavy atoms) that stops Vina stalling forever. |
| `vina_runner.py` | 124 | AutoDock Vina invocation, seeded and reproducible, 600 s per-ligand timeout. |

### Batch docking — `src/batchdock/` (runs in Docker, `docker/docking/Dockerfile`)

Every medicine x every target, from a Postgres job queue. See `docs/infrastructure/BATCH_DOCKING.md`.

| File | Responsibility |
| --- | --- |
| `schema.sql` | The `docking` schema (= `web/supabase/migrations/0005_docking_queue.sql`). |
| `config.py` | Content-hashed scientific parameters; operational env settings. |
| `prepare.py` | Ligands (1,761, once) and receptors (4, cofactor kept), PDBQT validation. |
| `queue.py` | Enqueue, SKIP LOCKED claims, leases, retries with backoff, stale recovery. |
| `engine.py` | Vina invocation and cross-checked output parsing. |
| `worker.py` | Long-lived multi-slot worker with heartbeat and graceful shutdown. |
| `progress.py` | Campaign status computed from the database. |
| `validation.py` | QC checks and the redocking validation run that gates the full batch. |
| `artifacts.py` | Local cache + Supabase Storage, SHA-256 verified. |
| `calibrate.py` | Measures 1..N parallel slots on real queue jobs and picks the fastest stable count. |
| `cli.py` | `python -m src.batchdock <command>`; wrapped by `npm run docking:*`. |


### Everything else

| File | Lines | Responsibility |
| --- | ---: | --- |
| `src/clinical/evidence.py` | 156 | ClinicalTrials.gov queries; records that a medicine was searched even when nothing was found. |
| `src/ranking/rank.py` | 228 | Combines prediction, docking and evidence into a candidate ordering. |

### Pipeline — `src/pipeline/`

One module per stage; each is runnable as `python -m src.pipeline.<name>`.

| File | Lines | Stage |
| --- | ---: | --- |
| `ingest.py` | 272 | **Collect** — ChEMBL + Orange Book. |
| `process.py` | 181 | **Decode** — standardize, fingerprint, describe. |
| `train.py` | 183 | **Predict (1)** — build datasets, train, evaluate, consider promotion. |
| `predict.py` | 102 | **Predict (2)** — score the approved library. |
| `dock.py` | 328 | **Validate** — prepare receptors, dock candidates, store poses. |
| `clinical.py` | 165 | **Deliver** — trial history for scored medicines. |
| `classify.py` | ~190 | Existing use + anti-infective classification for every approved medicine. Filters nothing; the website reads the status. |
| `run.py` | 109 | Runs every stage in order. |
| `runlog.py` | 121 | Run records, error capture, and `mark_stale_runs()` for interrupted jobs. |

---

### Update worker — `src/updater/` (runs only in Docker)

See `docs/infrastructure/UPDATE_WORKER.md`. Inference only; image built from `docker/worker/Dockerfile`.

| File | Purpose |
| --- | --- |
| `run.py` | Entry point: `--check`, `--dry-run`, `--trace CHEMBL_ID`, or a publishing run. |
| `models.py` | Loads the four ACTIVE artifacts, verifying each against the manifest first. |
| `integrity.py` | SHA-256, bundle-metadata and library checks, and the known-answer self-test. |
| `model_manifest.json` | Pinned checksums and known answers. Generated by `scripts/build_worker_manifest.py`. |
| `features.py` | The production featuriser, identical to `src/pipeline/process.py`. |
| `trace.py` | Read-only end-to-end trace of one medicine against Supabase. |
| `sources.py` | ChEMBL + Orange Book sweep. |
| `store.py` | Supabase reads and the only writes (molecules, drugs, predictions, run records). |
| `config.py` | Environment configuration and the expected model versions. |

## `tests/` — Python suite

```bash
./.venv/Scripts/python.exe -m pytest tests/ -o addopts="" -q
```

| File | Lines | Covers |
| --- | ---: | --- |
| `conftest.py` | 95 | Fixtures: config, temporary databases. |
| `helpers.py` | 142 | Synthetic chemistry generators (real SMILES, 27 scaffolds). |
| `test_integration.py` | 515 | End-to-end pipeline on a temporary database. |
| `test_ml.py` | 460 | Splitting, leakage, training, metrics, promotion. |
| `test_docking.py` | 370 | Receptor prep, ligand guard, Vina parsing. |
| `test_ingestion.py` | 349 | ChEMBL and Orange Book parsing, HTTP retries. |
| `test_ranking_and_db.py` | 334 | Ranking, schema, migrations. |
| `test_chemistry.py` | 169 | Standardisation, fingerprints, descriptors. |
| `test_labeling.py` | 163 | Thresholds, censored relations, ambiguous band. |

---

## Data, models and tools

| Path | Contents |
| --- | --- |
| `data/amr.sqlite` | The live database. |
| `data/raw/`, `data/processed/` | Downloaded payloads and derived artifacts; `processed/docking` holds poses. |
| `data/external/receptors/` | Prepared PDB receptors. |
| `models/*.joblib` | The four ACTIVE models only (pinned in `src/updater/model_manifest.json`). |
| `configs/config.yaml` | Thresholds, paths, model and docking settings. |
| `configs/targets.yaml` | One docking target per pathogen, with its binding-site definition. |
| `tools/vina.exe` | AutoDock Vina 1.2.5. |
| `scripts/check_environment.py` | Verifies RDKit, Vina, and the rest of the toolchain. |
| `scripts/backfill_curves.py` | Recomputes stored evaluation curves. |
| `scripts/build_worker_manifest.py` | Pins the worker's model checksums and known answers from `models/` and the research DB. |
| `scripts/promote_clean_dataset_models.py` | Promotes on dataset integrity when metrics tie, with the reason recorded. |
| `scripts/experiments/` | Task 003 local model experiments: baseline snapshot, data-quality audit, calibration, paired comparison, candidate saving. Opens the database read-only and verifies production checksums before running; writes only to `models/experimental/` and `docs/reports/experiments/`. |
| `models/experimental/` | Experimental calibrated candidates (`RFCAL-<pathogen>-exp1`). Not registered, not served, not production. |
| `docs/reports/experiments/` | The JSON every model report is written from. |

### Database tables

`molecules`, `drugs`, `bioactivity`, `pathogens`, `targets`, `dataset_versions`,
`dataset_members`, `model_versions`, `model_benchmarks`, `predictions`,
`docking_runs`, `docking_results`, `clinical_queries`, `clinical_trials`,
`medicine_classes`, `medicine_indications`, `medicine_use_status`,
`pipeline_runs`, `pipeline_errors`, `data_sources`, `settings`, `schema_info`.

`medicine_use_status` holds one anti-infective status per medicine
(`antibacterial`, `other_anti_infective`, `not_anti_infective`,
`unclassified`) with the codes that decided it. The website's repurposing
candidates leave out `antibacterial` only; `unclassified` is kept and marked.
The definition lives once, in `web/src/lib/queries/repurposing.ts`
(`candidateFilter`), and serves the dashboard, the pathogen lists, the
condition view and both CSV exports.

`medicine_primary` picks one product row per medicine. In Postgres it is a
materialized view (`web/supabase/migrations/0006_amr_query_performance.sql`,
applied 2026-12-15) refreshed by `scripts/export_to_postgres.py` after `drugs` is
written; in SQLite it is a plain view (`src/db.py`). `ONE_PER_MEDICINE` in
`web/src/lib/queries/investigate.ts` reads it. `web/tests/medicine-primary.test.mjs`
fails if the view goes stale.

`clinical_queries` is the one that is easy to overlook and matters most: it
records that a medicine *was searched*, which is what lets the interface say
"not yet checked" instead of implying no evidence exists.

---

## Rules the code enforces

These are not style preferences; they are the constraints the project is built
around, and each has a test.

1. **A percentage always carries its meaning.** `explain.percent()` takes the
   label as a required argument and rejects any label implying clinical benefit.
2. **Only four bacteria may show a probability.** `data.match_modelled_pathogen()`
   gates every prediction, docking and measurement lookup. Any other condition
   gets documented evidence and an explicit statement that no model exists.
3. **Absence of evidence is not evidence of absence.** "No evidence found",
   "not yet checked" and "no effect" are three different statements and the UI
   never collapses them.
4. **A study is not an outcome; an approval is not an indication.** Trial
   records and Orange Book status are presented as history, never as efficacy or
   as approval for the condition being explored.
5. **Model selection uses prevalence-adjusted PR-AUC**, on the validation split
   only. Raw PR-AUC is inflated by class balance and once kept a ROC-0.67 model
   in service.
6. **No number in the interface is hard-coded.** Every count is read from the
   database at render time.
7. **A scaffold carries no stereochemistry.** `chemistry.standardize.murcko_scaffold_for()`
   is the single definition. Two enantiomers are one scaffold, so they cannot be
   split across train and test. `ml/sanity.py` raises CRITICAL if a scaffold or a
   connectivity skeleton ever straddles a partition again.
8. **Only the ACTIVE model's predictions are shown.** `predictions` is unique per
   (molecule, pathogen, model version), so a retrain adds a generation rather than
   replacing one. Every website query joins `model_versions` on
   `status = 'ACTIVE'`; without it a medicine appears twice with two probabilities.
