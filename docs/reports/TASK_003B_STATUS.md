# Task 003 / 003B — status: what is done, what is left

> **Superseded 2026-12-16 by Task 003C.** Read `docs/reports/AMR_V2_RELEASE_READINESS_REPORT.md`
> for the current state. Since this file was written: the work was committed (`e114ffc`), migration
> 0006 was **applied** and the code switched to it (`ba2c719`), and both were merged to `master`
> (`ad0c83a`) and pushed. Task 003C then ran `npm ci`, the production build, every regression suite,
> the responsive and accessibility sweep and the PRD and roadmap reconciliation listed in §2.2 below.
> This file is kept as the 003B record.

**Date:** 2026-12-15
**Branch:** `feat/amr-intelligence-v2-finalization`, created from `master` at `e3dcd36`.
**Committed:** nothing yet. All work below is in the working tree.
**Not done anywhere:** no production model change, no production database write, no deployment, no
docking execution, no cloud provisioning.

---

## 1. Done

### 1.1 Models and science (Task 003)

| What | Where |
| --- | --- |
| Baseline frozen and verified; 24 of 24 metrics reproduced within 1e-6 | `scripts/experiments/baseline_snapshot.py`, `docs/reports/experiments/baseline_snapshot.json` |
| Data-quality audit, including the conflicting-measurement finding | `scripts/experiments/data_quality.py`, `docs/reports/experiments/data_quality.json` |
| Calibration experiment, three designs x two methods x four pathogens | `scripts/experiments/calibrate.py` |
| Paired comparison against the production models | `scripts/experiments/compare.py`, `docs/reports/experiments/comparison.json` |
| Four experimental candidates saved with checksums and limitations | `scripts/experiments/save_candidates.py`, `models/experimental/RFCAL-*-exp1.joblib`, `docs/reports/experiments/experimental_manifest.json` |
| Refinement report | `docs/reports/MODEL_REFINEMENT_REPORT.md` |
| Calibration report | `docs/reports/MODEL_CALIBRATION_REPORT.md` |
| Comparison report | `docs/reports/MODEL_COMPARISON_REPORT.md` |
| Promotion proposal (recommends review, not promotion) | `docs/reports/MODEL_PROMOTION_PROPOSAL.md` |
| Task 003 final report | `docs/reports/TASK_003_FINAL_REPORT.md` |

### 1.2 Scientific documentation corrections (003B §2)

| What | Where |
| --- | --- |
| Random-forest score described as the mean of the trees' predicted class probabilities, not a count of tree votes | `web/src/lib/science.ts`, `web/src/lib/interpretation.ts`, `docs/reports/MODEL_CALIBRATION_REPORT.md` |
| "Not significant" separated from "equivalent"; no equivalence test was run | `docs/reports/MODEL_COMPARISON_REPORT.md` §4, `MODEL_PROMOTION_PROPOSAL.md` |
| Selecting the winning variant on the test split documented as a design weakness and an upper estimate | `docs/reports/MODEL_COMPARISON_REPORT.md` §5 |
| All calibration work labelled exploratory internal evaluation | the three model reports' status lines |

### 1.3 Website (Task 003 + 003B §1)

| What | Where |
| --- | --- |
| Docking provenance per medicine per target: PDB id, chain, UniProt, pocket definition, box, receptor atoms, engine settings | `web/src/components/evidence/StructuralEvidence.tsx`, `web/src/lib/queries/docking.ts` |
| Docking section rebuilt as cards with the structure named | `web/src/app/investigate/[moleculeId]/page.tsx` |
| Section B rebuilt as a compact ledger | `web/src/components/evidence/EvidenceSummary.tsx` |
| Section C rebuilt: one score per card, shared meaning said once, label kept on every percentage | `web/src/components/evidence/PredictionSummary.tsx` |
| Section D: the ten answers aligned into a hairline grid | `web/src/components/evidence/PredictionInterpretation.tsx` |
| Section E: duplicate source list removed, indication tags restyled | `web/src/components/evidence/MedicalBackground.tsx` |
| Methodology page: six editorial sections | `web/src/app/methodology/page.tsx` |
| Future Vision page and its three diagrams | `web/src/app/future/page.tsx`, `web/src/components/future/diagrams.tsx` |
| Model card route | `web/src/app/models/[version]/page.tsx` |
| Loading skeletons and not-found page | `web/src/components/primitives/Skeleton.tsx`, `web/src/app/*/loading.tsx`, `web/src/app/not-found.tsx` |
| Investigate list: candidate cards, funnel strip, quieter computational frame | `web/src/components/investigate/index.tsx`, `web/src/app/investigate/page.tsx` |
| Dashboard figures and pathogen tiles | `web/src/app/dashboard/page.tsx` |
| Hero: kicker line, both data cards rebuilt in the new art direction, trimmed so both are visible without scrolling (card two ends at 908px of a 950px viewport) | `web/src/app/page.tsx` |
| Registered-studies table: shorter row tags, system header type, hover row | `web/src/components/investigate/index.tsx`, `web/src/app/globals.css` |
| Figures unified to the display face site-wide; one small-caps label style | `web/src/app/page.tsx`, `web/src/components/story/*` |
| Bento grid on phones, site-wide | `.amr-bento` in `web/src/app/globals.css`, applied on home, dashboard, investigate, methodology, future |

### 1.4 Accessibility (003B §4)

| Check | Result |
| --- | --- |
| Heading order, single `h1`, no skipped levels | pass on `/`, `/dashboard`, `/investigate`, the dossier, `/methodology`, `/future` |
| Links and buttons with no accessible name | none |
| `svg[role="img"]` without a label | none |
| Form fields without a label | none (the only hit was a hidden input) |
| Images without `alt` | none |
| Positive `tabindex` | none |
| Skip link | present, first in tab order, visible on focus |
| Focus indicator | 2px solid ochre outline on every focusable element |
| Reduced motion | global `prefers-reduced-motion` rule removes transitions, animations and smooth scrolling |
| Colour contrast | **one defect found and fixed**: `--color-faint` was 3.21:1 on paper and carries real text. Darkened to `#726d60`, now 4.69:1 on paper, 5.07:1 on raised |

### 1.5 Database (003B §3)

| What | Result |
| --- | --- |
| Hot-path profiling | the one-row-per-medicine window query over 34,009 `amr.drugs` rows dominates every candidate query |
| Planner cost | candidate count 3,879 today, 408 over a stored relation |
| **Measured execution time** (`EXPLAIN ANALYZE`, three runs) | **89.6 ms today, 7.3 ms over a stored relation**; name search `like '%aspirin%'` 23 ms |
| Query equivalence | the current query and the proposed view definition return **identical sets**: 0 rows either way, 1,761 rows, one per medicine, every medicine present |
| Equivalence as a repeatable test | `web/tests/medicine-primary.test.mjs` (read-only; also checks for a stale view once the migration is applied) |
| Migration, written and **not applied** | `web/supabase/migrations/0006_amr_query_performance.sql` |
| Report | `docs/reports/DATABASE_OPTIMIZATION_REPORT.md` |

### 1.6 Documentation

| What | Where |
| --- | --- |
| PRD-012, model development, evaluation and lifecycle | `docs/product/prds/PRD-012-MODEL-DEVELOPMENT-EVALUATION-LIFECYCLE.md` |
| PRD-011 given evaluation requirements and a link to PRD-012 | `docs/product/prds/PRD-011-GPU-DOCKING-INFRASTRUCTURE.md` |
| Codebase map: new routes, components, experiment scripts | `docs/architecture/CODEBASE_MAP.md` |

### 1.7 Tests run

| Suite | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run lint` | clean |
| `npm run test:science` | 11 pass, 0 fail |
| `node --test tests/data-integrity.test.mjs` | **87 pass, 0 fail** |
| Python `pytest tests/` | **348 passed, 11 skipped** (319 s) |
| Model artifact checksums vs `model_manifest.json` | all four match |
| Responsive sweep, 1440/1024/820/400/360 | no real overflow; the constant 15px/11px readings are the iframe scrollbar, not layout |

Three test assertions were updated, none weakened (renamed methodology headings, the overview's
section anchor, and a streamed redirect that Next now returns as a 200 with the redirect in the
body). One real defect was found by a test and fixed in the UI: a redesign had removed the
"AI-predicted activity" label from each prediction card.

---

## 2. Left to do

### 2.1 Needs your decision first

| Item | Why it is blocked |
| --- | --- |
| Commit and push | Nothing is committed yet. 003B §7 says no merge or deploy without approval; your earlier instruction was to push. Plan unless you say otherwise: commit on `feat/amr-intelligence-v2-finalization`, push **that branch** to GitHub (a Vercel preview, not production), and leave the merge to `master` and the production deploy to you |
| Applying migration 0006 | A production schema change. Also needs the pipeline refresh step and the SQLite view before `ONE_PER_MEDICINE` can be switched over: `DATABASE_OPTIMIZATION_REPORT.md` §6 |
| Promoting the experimental models | Needs independent scientific review; the evidence does not support promotion today |

### 2.2 Software work still open

| Item | Notes |
| --- | --- |
| `npm ci` and a production `next build` | 003B §6 asks for both; neither has been run this session. The dev server and tsc are clean, but a production build has not been proven |
| Interpretation unit tests re-run | `tests/interpretation.test.mjs` passed earlier in the session, before the last round of component edits |
| Final screenshots at all five widths | Captured ad hoc during the work; a clean final set has not been taken |
| PRD-001 to PRD-010 verification | 003B §5. Only PRD-011 and PRD-012 have been reviewed |
| Roadmap consistency pass | `docs/product/ROADMAP.md` has not been reconciled with PRD-012 or the Future Vision page |
| Empty states | The list and dossier empty states exist; a sweep for every empty case (no studies, no docking, no indications) has not been done |
| Overview and dashboard: remaining polish | The hero and the figures are done; the studies table is improved but still dense, and the dashboard funnel chart was not restyled |
| Release readiness report | `docs/reports/AMR_V2_RELEASE_READINESS_REPORT.md` is the 003B deliverable and has not been written: it needs the build and screenshot results above |
| Memory update | Project memory has not been updated with this session's state |

### 2.3 Known limitations that remain, by design

- Every score stays a **model score**. Calibration measured on literature compounds does not
  transfer to the approved-medicine population.
- M. tuberculosis remains poorly calibrated even after the best available correction (ECE 0.1021).
- Validation is internal only; no external, prospective or laboratory validation exists.
- Resistance-phenotype coverage is 7.2% overall and 0.0% for E. coli: the models describe species.
- No per-prediction explanation exists, and the site says so rather than inventing one.
- Conflicting literature measurements (up to 7.0% of measured compounds per pathogen, spreads up to
  14.3 log units) are reported, not resolved.
