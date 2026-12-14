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

## Remaining work, checked against the original Task 003 brief

Status key: **Done**, **Partial** (built but incomplete), **Open** (not started), **Review** (must not be done by engineering alone). Section numbers are those of the brief.

### Sections 2 to 4: audit and model quality
| Brief item | Status | What is left |
| --- | --- | --- |
| Inspect repo, docs, PRDs, DB, tests, deck | Done | The deck slides are images; only its speaker notes were readable. Re-read the slides visually if the original vision needs quoting. |
| Before screenshots | Done | 18 images in `docs/reports/visual/before/`. |
| Model audit (versions, provenance, features, labels, metrics, split, leakage, overlap, imbalance, calibration, reproducibility, artifacts, resistance coverage) | Done | `docs/reports/MODEL_QUALITY_AUDIT.md`. A bit-identical retrain check was not run (not authorised). |
| Percentages: probability or model score | Done | Model score. Site wording changed. |
| Four model cards | Done | `docs/models/`. Link them from `/methodology` (they are in the repo, not yet served by the site). |
| **Model tuning, calibration, retraining, promotion** | **Review** | Not authorised in Task 003. Needs the PRD-007 gates: a calibration study on held-out data, hyperparameter review, an external validation set, resistance-phenotype evaluation, per-prediction uncertainty, a validated explanation method, an independent reviewer, and owner approval. |

### Sections 5 and 6: interpretation layer and three levels
| Item | Status | What is left |
| --- | --- | --- |
| Deterministic ten-answer layer with tests | Done | |
| Source links on every answer | Partial | Medical background cites sources; the ten answers name their record but do not link each one. Add per-answer provenance. |
| Level 1 plain language, Level 3 technical | Done | |
| Level 2 medical interpretation | Partial | Approved use, ATC group, FDA class and registered studies are shown. Drug-class pharmacology from authoritative references and published evidence are not stored, so they are shown as unavailable. Decide whether to ingest such references. |
| Links from a score to model card and methodology | Partial | Methodology link exists; model-card pages are not served. |

### Section 7: medicine dossier A to I
| Section | Status | What is left |
| --- | --- | --- |
| A header | Partial | Has classification, role, structure, facts, score date. Missing an explicit "data coverage" line and a true "last verified data update" (only the model score date is shown). |
| B summary | Done | |
| C prediction cards | Partial | Has organism, score, version, training status, threshold, explanation availability. Add a visible "methodology" link per card and a per-card limitation line. |
| D understanding | Done | |
| E medical background | Done | |
| F experimental | Done | Raw rows are in an expandable panel. |
| G structural | Done | |
| H clinical | Partial | Search, condition and status filters and pagination exist. "Published results", "established outcomes" and "directly relevant evidence" are not captured by the database, so they are stated as unavailable; the design for them is open. |
| I limitations | Done | |
| Loading and error states for the dossier | Open | Add `loading.tsx` skeleton and an error view. |
| Regression tests for the dossier components | Partial | Logic is tested; rendered component and responsive behaviour are not. |

### Sections 8 to 10: design system and whole-site refinement
| Item | Status | What is left |
| --- | --- | --- |
| Eight evidence classes, reusable components | Done | |
| Centralised design tokens | Partial | Tokens exist in `globals.css`; the new tile and glass styles should be moved into named tokens. |
| Homepage, overview, dashboard, medicine search, footer | **Open** | Audited, not restyled. Only the header and footer links changed. |
| Loading, empty and error states across the site | Open | |
| `/dashboard` overflow at 820px | Open | Pre-existing. |
| Premium visual direction, quiet cards | Partial | Quiet tiles are on `/future` and shared styles; apply Apple-style restraint across all pages. |

### Sections 11 to 14: methodology and Future Vision
| Item | Status | What is left |
| --- | --- | --- |
| `/methodology` content (scope, sources, workflow, registry, validation, interpretation, evidence kinds, limits, versions) | Done | |
| Make `/methodology` calm and premium | **Open** | Owner feedback: too busy. Rewrite with `PageSection`, about six groups, keep the SVG training figures. |
| Serve model cards and technical docs from the site | Open | |
| `/future` ten sections and 13A, 13B content | Partial | All content is present in condensed form. Not yet standalone: seven product divisions are shown, but 13A items 3 to 6 (enterprise, cloud, integration, commercial lists) are condensed into a few tiles; restore the full lists in an expandable "full list" if wanted. |
| 13A item 7 visual transition (prototype, website, software, cloud, institution) | Partial | The roadmap rail shows it; an ecosystem architecture diagram is missing. |
| 13B "Beyond CPU" architecture diagram | Open | Currently tiles only. Draw a conceptual SVG (CPU today, GPU-capable later, cloud, validation gates). No benchmarks. |
| Cinematic but restrained transitions, interactive roadmap | Open | |
| Mobile presentation of `/future` | Partial | Checked at 400px once; recheck after the redesign. |

### Section 15: performance and accessibility
All **Open** as verification: server and client boundaries (the page is server-rendered; `GlassNav` is the only new client component), image optimisation, JS bundle impact, layout stability, keyboard and screen-reader pass, contrast, reduced motion in a browser, loading performance.

### Section 16: data contracts
Done for what exists. If explanation metadata is ever added it needs a typed contract, authoritative source, validation rules and model-version match. No schema change or production migration was made.

### Sections 17 and 13B: documentation
| Item | Status |
| --- | --- |
| PRD-007 to PRD-011, cross-references, roadmap, PRD-003 update | Done |
| Technology assessment requirements for alternative docking engines (in PRD-011) | Done; the assessment itself (candidate engines, evidence) is **Open** and future work |
| Update README | Done |
| `docs/architecture/CODEBASE_MAP.md` entries for the new routes and components | Open |
| Final numbers in the three reports | Open |

### Section 19: testing and verification
| Item | Status |
| --- | --- |
| Regression tests: interpretation, training labels, missing explanation, missing evidence, model-version consistency, antimicrobial classification, study interpretation, future versus implemented | Done (39 unit tests in `interpretation.test.mjs`) |
| Regression tests: responsive component behaviour, loading and error states | Open |
| TypeScript, ESLint | Done on source (clean) |
| `npm run test:data` | Done: 87 of 87 on a stable tree (an earlier run showed 3 dashboard-count failures that did not recur; they coincided with a branch switch and merge while the dev server was running) |
| `npm run test:science` | Done (11 of 11 at last run) |
| Next.js production build locally | Open (a Vercel preview build did succeed) |
| Python suite | Open |
| Database connectivity | Done (pages render against it) |
| After screenshots at 1440, 820, 400 for all major pages | Partial |

### Sections 21 and 22: boundaries and deliverables
- The brief said not to push or deploy. The owner later approved pushing, merging to `master` and deploying; that approval is recorded here. Nothing else outside the brief was changed: no production data, no model, no queue, no docking.
- Deliverables: reports exist but need final numbers; after screenshots incomplete.

### Docking run
FUL-20261003 is untouched. Restarting a worker needs the owner's approval.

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
