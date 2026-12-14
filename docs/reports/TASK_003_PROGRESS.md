# Task 003 progress handoff (paused 2026-12-14)

Branch `feat/amr-intelligence-v2`, branched from `chore/security-reliability`. Work was stopped by the owner part-way through Phase C. Nothing was deployed. No production database record, model, queue or docking job was changed.

State at pause: `tsc --noEmit` clean; `node --test tests/interpretation.test.mjs tests/science.test.mjs` 41 of 41 pass. The new components and the new query have **not** been rendered, linted or built, and no page uses them yet.

## Done

- **Phase A audit** (read-only): repository, CLAUDE.md, roadmap, PRDs, deck speaker notes (the deck slides are images; the notes are the only text), model registry, calibration bins, artifact checksums, training overlap.
- **Before screenshots**: 18 images (6 pages x desktop 1440, tablet 820, mobile 400) in `docs/reports/visual/before/`. `/dashboard` already overflows horizontally at 820px (scrollWidth 823, clientWidth 805). That overflow is pre-existing.
- **Interpretation layer** (pure, deterministic, tested): `web/src/lib/interpretation.ts`, `models.ts`, `evidence.ts`; tests in `web/tests/interpretation.test.mjs`.
- **Model query**: `web/src/lib/queries/models.ts` (`getActiveModels`, `getModelCoverage`). Not yet run against the database.
- **Components** in `web/src/components/evidence/`: `EvidenceMark`, `DossierSection`, `DossierNav`, `ModelCard`, `ModelMetadata`, `PredictionSummary`, `PredictionInterpretation`, `MedicalBackground`, `EvidenceProvenance`, `MethodologyDisclosure`.
- **Study search**: `getStudies` gained `text` and `statusGroup` filters; `StudyRow` now shows whether the condition text names a modelled bacterium and what the registry status does and does not say.

## Not done

1. Components still to write: `MedicineIntelligenceHeader`, `EvidenceSummary` (plus a pure `buildEvidenceSummary` with tests), `ExperimentalEvidence`, `StructuralEvidence` (move `DockingRuler` out of the page), `ClinicalEvidence` (filter form for `sc`, `sq`, `ss`), `ResearchLimitations`.
2. Rewrite `web/src/app/investigate/[moleculeId]/page.tsx` into sections A to I using those components. Keep the existing data fetching and the graceful-degradation pattern.
3. New pages: `/methodology` (model registry, ModelCards, evidence legend, limits, version history) and `/future` (all of sections 13 and 13A, 13B, with status labels and "Future Product Concept" labelling). Add both to `Header.tsx` (the nav pill is a CSS grid sized from the item count; check it at 400px) and to the footer.
4. Model cards for the four active models, `docs/reports/MODEL_QUALITY_AUDIT.md`, `EXPLAINABILITY_IMPLEMENTATION_REPORT.md`, `WEBSITE_REDESIGN_REPORT.md`.
5. PRD-007 to PRD-010, PRD-011 (GPU docking), cross-references from PRD-001, 002, 003, 004, 006, 007, 010; update `docs/product/ROADMAP.md`, PRD-003 and the expansion PRD.
6. Verification: eslint, `next build`, `npm run test:data`, `npm run test:science`, Python suite, Playwright at 1440/820/400, after screenshots, reduced-motion and keyboard check.
7. Update memory and write the final report.

Design skills the owner loaded for this work (`/snowbros`, UI/UX): ui-ux-pro-max, frontend-design, impeccable, taste-skill, emil-design-eng, design-system, ui-styling, vercel-web-design-guidelines. Constraints that matter here: the project already has a design identity (warm paper, Bricolage + Literata + Geist Mono, 2px corners), so refine it rather than replace it; this is an Operate/Read surface, so restraint, no decorative motion, no eyebrow-label spam, no gradients; the `/future` page is the one place for committed, editorial ambition.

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
