# Task 003 progress handoff (updated 2026-12-14, second pause)

Branch `feat/amr-intelligence-v2`, branched from `chore/security-reliability`. Work was stopped by the owner a second time. This update records what was built after the first pause. The owner then approved pushing the branch to GitHub and a Vercel preview. No production database record, model, queue or docking job was changed. Nothing was merged to `master` and no production promotion was made.

## Done since the first pause

- **Medicine page** rebuilt as a nine-section dossier (A header, B evidence summary, C prediction overview, D understanding the result, E medical background, F experimental, G computational structural, H clinical with text, condition and status filters, I limitations). Data fetching and per-query graceful degradation kept.
- **New components**: `MedicineIntelligenceHeader`, `EvidenceSummary`, `ExperimentalEvidence`, `StructuralEvidence` (`DockingRuler`, `DockingExplainer`), `ClinicalEvidence`, `ResearchLimitations`, `GlassNav`, `PageSection`, `components/future/*`, `components/story/MethodParts`.
- **`lib/evidenceSummary.ts`** (pure, tested) and **`lib/future.ts`** (typed vision content, tested: only the prototype and website are "implemented", no dates, figures or partner claims).
- **`/methodology`** built and **`/methods` merged into it** (the old story page, its SVG training figures and the "how to read a result" section now live there; `/methods` redirects). Model cards render from stored records. A bug where Postgres jsonb metrics read as "not recorded" was fixed in `lib/queries/models.ts`.
- **`/future`** built: vision, intelligence, ecosystem (seven working names), AMR Studio concept labelled Future Product Concept, "Beyond CPU. A New Era of Computational Research.", collaboration, roadmap, responsibility. Status words only.
- **Glass section nav** (`GlassNav`) on both new pages: docks under the site header, drops in, bubble follows the chapter being read, progress hairline, reduced motion respected.
- **Docs**: PRD-007 to PRD-011, cross-references in PRD-001, 002, 003, 004, 006, roadmap and PRD-003 updated, four model cards in `docs/models/` (generated read-only from stored records), `MODEL_QUALITY_AUDIT.md`, `EXPLAINABILITY_IMPLEMENTATION_REPORT.md`, `WEBSITE_REDESIGN_REPORT.md`.
- **Tests updated on purpose** in `web/tests/data-integrity.test.mjs`: the dossier order changed, model versions are now shown on the medicine and methodology pages (model transparency), and `/methods` became `/methodology`. Infrastructure and credential terms are still forbidden everywhere.
- After screenshots in `docs/reports/visual/after/` (partial).

## Not done (resume here)

1. **Visual noise pass**: the owner said the two new pages still look too busy. A quieter version (large type, one soft tile surface, no borders or bars) was written for `/future` and the shared tile styles, but `/methodology` still uses the earlier denser layout (Block with sticky side column, Phase and Step circles, many cards). Rewrite `/methodology` with `PageSection`, fewer groups and the same quiet tiles, then check both at 1440, 820 and 400.
2. **Verify**: run `npm run test:data` (the last run after the test edits did not finish before the stop; the run before them had 83 of 87 passing, and the 4 failures were the intentional changes described above), `npm run build`, the Python suite, and take final screenshots at all three widths. ESLint and `tsc` were clean on the source; a stale `.next/types` error mentions the deleted `/methods` route until the dev server regenerates it.
3. **Pages not restyled**: homepage, dashboard and search were audited but not changed. `/dashboard` still overflows at 820px (pre-existing).
4. **Docs still to add**: final verification results in `WEBSITE_REDESIGN_REPORT.md`, README or architecture map entries for the new routes, and a note in `docs/architecture/CODEBASE_MAP.md`.
5. **Accessibility check**: keyboard pass and screen-reader pass on the new pages and the GlassNav; reduced-motion was handled in CSS but not tested in a browser.
6. **Spec items not started**: a regression test for responsive component behaviour and loading and error states, and a dedicated loading skeleton for the medicine page.
7. The docking run (below) is untouched and needs the owner's approval to restart.

## Audit findings so far (read from `data/amr.sqlite`, read-only)

The four active models are RF-mrsa-v4, RF-ecoli-v4, RF-kpneumoniae-v5, RF-mtb-v5. All are random forests on `morgan-r2-1024-v1` fingerprints, trained 2026-09-21 on dataset `DS-20260921-fe8c6cb8-78df2c`, scaffold split, seed 42. Artifact SHA-256 for all four matches `src/updater/model_manifest.json`. Library versions at training equal the current environment (Python 3.14.3, scikit-learn 1.9.1, numpy 2.5.3, rdkit 2026.03.6).

| Model | Test n | Share active | ROC-AUC | PR-AUC (adjusted) | Brier | ECE (10 bins) |
| --- | --- | --- | --- | --- | --- | --- |
| RF-mrsa-v4 | 913 | 80.0% | 0.959 | 0.990 (0.948) | 0.081 | 0.110 |
| RF-ecoli-v4 | 1,063 | 77.4% | 0.953 | 0.986 (0.940) | 0.071 | 0.058 |
| RF-kpneumoniae-v5 | 840 | 74.2% | 0.975 | 0.991 (0.965) | 0.054 | 0.064 |
| RF-mtb-v5 | 852 | 53.2% | 0.951 | 0.963 (0.922) | 0.110 | 0.183 |

ECE is computed by this project from the stored `curves_json` calibration bins; it is not a stored metric.

1. **The scores are not calibrated probabilities.** The random forests have no calibration step (`CalibratedClassifierCV` is used only for the linear SVM). The stored bins show the scores are under-confident in the middle: for M. tuberculosis, scores around 0.65 were followed by an observed active rate near 1.0; for MRSA, scores around 0.45 by about 0.74. Rank order is good, absolute values are not. The percentage should be described as a model score. The bins also come from literature compounds that are 53 to 80% active, so they do not transfer to approved medicines.
2. **Validation is internal only.** Scaffold-split held-out data from the same ChEMBL literature. No external, prospective or laboratory validation exists.
3. **Species, not phenotype.** Resistant-strain share of labels is 12.9% (MRSA), 0.0% (E. coli), 13.9% (K. pneumoniae), 1.9% (M. tuberculosis), 7.2% overall (`docs/research/LIMITATIONS.md`).
4. **Training overlap with screened medicines**: MRSA 74, E. coli 79, K. pneumoniae 84, M. tuberculosis 54 of 1,864 scored molecules per pathogen are in the model's own training data, so their scores are recall.
5. **No per-prediction explanation is stored anywhere.** The interface must say so, not invent one.
6. **The database has no field for published trial results.** "Completed" can never be read as success, and the interface says published results are not captured.
7. The deck notes say 6,764 predictions (1,691 medicines x 4). The database now holds 1,864 predictions per pathogen for the current model versions. Different snapshots; do not quote either without reading the live count.
8. The deck does not contain a future-vision slide (graph networks, combination therapy, IP). Those directions come only from the Task 003 brief and `CLAUDE.md`.

## The unfinished docker job

Read-only `python -m src.batchdock status` (credentials loaded from the git-ignored `docking.env`, nothing printed):

- Run `FUL-20261003-071109-4456f1`, engine AutoDock Vina 1.2.5, status still RUNNING, 0 workers online.
- 7,044 jobs expected (1,761 medicines x 4). Completed 3,533 (50.2%). Queued 3,478. Running 0. Docking failed 1. Ligand preparation failed 32. 859 medicines processed, 902 remaining.
- The last worker (`amr-docking-worker-1`) was shut down on request: "shutdown requested: no new jobs; 8 running", 8 running jobs RELEASED back to the queue, then "worker stopped: 693 completed, 1 failed". Container exited with code 0.
- Per the earlier owner decision, job 4976 and the held non-top-1k jobs stay held. To resume: restart the worker from `docker/` with the owner's approval. Nothing was started in this task.

## Boundaries still in force

No deploy, no production DB write, no model retrain or promotion, no docking, no CI/CD, no Oracle provisioning. The owner approved a push of this branch on 2026-12-14; nothing else was approved.
