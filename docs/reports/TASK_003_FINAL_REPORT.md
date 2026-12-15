# Task 003 — AMR Intelligence 2.0: final report

**Date:** 2026-12-15
**Branch:** `master` (the task brief named `feat/amr-intelligence-v2`; both refs were at the same
commit when the work began, and the work was done on `master`).
**Authorisation used:** local development, model quality review, local refinement and statistical
evaluation of the existing classifiers, experimental artifact creation, website redesign,
documentation, local testing, local commits.
**Authorisation not used:** no production model replacement, no production prediction update, no
production database write, no new biological target, no molecule generation, no docking execution,
no GPU engine, no cloud provisioning, no desktop application, no CI/CD.

---

## 1. Status of every requirement

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Model quality review and baseline verification | COMPLETE | `MODEL_REFINEMENT_REPORT.md` §2; 24 of 24 metrics reproduced within 1e-6 |
| 2 | Data quality audit | COMPLETE | `MODEL_REFINEMENT_REPORT.md` §3; `docs/reports/experiments/data_quality.json` |
| 3 | Model refinement | COMPLETE (calibration only) | `MODEL_REFINEMENT_REPORT.md` §4–5 |
| 4 | Calibration assessment | COMPLETE | `MODEL_CALIBRATION_REPORT.md` |
| 5 | Candidate vs baseline comparison | COMPLETE | `MODEL_COMPARISON_REPORT.md` |
| 6 | Experimental artifacts with governance records | COMPLETE | `models/experimental/`, `docs/reports/experiments/experimental_manifest.json` |
| 7 | Model promotion | DEFERRED — REQUIRES SCIENTIFIC REVIEW | `MODEL_PROMOTION_PROPOSAL.md`; not authorised, and the evidence does not support it |
| 8 | Per-prediction explainability | BLOCKED | No explanation is stored by any model; producing one means retraining or an attribution method on the production artifacts, which needs review. The site states "Explanation of this score: not available" rather than inventing one |
| 9 | Nine-section medicine dossier | COMPLETE | `web/src/app/investigate/[moleculeId]/page.tsx`, sections A–I |
| 10 | Docking provenance per medicine, per target | COMPLETE | `DockingProvenance` in `web/src/components/evidence/StructuralEvidence.tsx`; verified against the live records for all four targets |
| 11 | Methodology page simplified to six sections | COMPLETE | `web/src/app/methodology/page.tsx` |
| 12 | Future Vision page and diagrams | COMPLETE | `web/src/app/future/page.tsx`, `web/src/components/future/diagrams.tsx` |
| 13 | AMR Studio / ecosystem vision | COMPLETE (as a vision, labelled) | `/future`; every item carries its status, nothing is shown as built |
| 14 | GPU migration documentation | COMPLETE | PRD-011, with evaluation requirements added and tied to PRD-012 |
| 15 | Premium website redesign | PARTIAL | Done: dossier sections B–G, investigate list and funnel, dashboard figures, methodology, future, loading and not-found states, mobile bento. Not done: a full restyle of the overview hero and the registered-studies table |
| 16 | Responsive verification at five widths | PARTIAL | 1440/1024/820/400 verified with zero overflow on the changed pages; 360 shows only the known iframe scrollbar artifact. Not every page was re-measured after the last round of edits |
| 17 | Accessibility | PARTIAL | Shape-plus-word evidence marks kept, `role="img"` with text equivalents on diagrams, status in words, reduced-motion honoured. No full audit with a screen reader was run |
| 18 | PRD-012 — model lifecycle | COMPLETE | `docs/product/prds/PRD-012-MODEL-DEVELOPMENT-EVALUATION-LIFECYCLE.md` |
| 19 | PRD-001..011 verification | PARTIAL | PRD-011 reviewed and updated; the rest were not re-read line by line |
| 20 | Four model reports | COMPLETE | `MODEL_REFINEMENT_REPORT.md`, `MODEL_CALIBRATION_REPORT.md`, `MODEL_COMPARISON_REPORT.md`, `MODEL_PROMOTION_PROPOSAL.md` |
| 21 | Codebase map updated | COMPLETE | `docs/architecture/CODEBASE_MAP.md` |
| 22 | Database optimization | PARTIAL — PROPOSED, NOT APPLIED | `DATABASE_OPTIMIZATION_REPORT.md`, `web/supabase/migrations/0006_amr_query_performance.sql`; applying it is a production schema change |
| 23 | Final verification | COMPLETE | §3 below |

## 2. What changed, in one paragraph each

**Models.** Nothing in production. Four experimental calibrated candidates were built, measured and
recorded, and a lifecycle PRD now defines the gates that did not exist when the current models were
promoted. The honest summary: calibration is measurably better on a literature hold-out, and that
is not enough to change a single number or word the site shows, because the calibrated population
is not the screened population.

**Website.** The dossier now explains each docking run with its real PDB structure, chain, UniProt
id, pocket definition, box, receptor atom count and engine settings, read from the stored run
configuration. Section B became a compact ledger, section C stopped repeating the same three
sentences four times while keeping the label on every percentage, the ten interpretation answers
became an aligned record, and docking became four cards with their structure named. The methodology
page is six editorial sections instead of ten numbered blocks. Loading, not-found and model-card
routes exist. Mobile uses a two-column bento across the site.

**Database.** Measured, not changed. The dominant cost is one window query over all 34,009 rows of
`amr.drugs`, re-run by every candidate count and list; a stored relation would cut the planner cost
of the candidate count from 3,879 to about 408.

## 3. Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run lint` | clean |
| `npm run test:science` | 11 pass, 0 fail |
| `node --test tests/data-integrity.test.mjs` | 87 pass, 0 fail |
| Production model checksums vs `model_manifest.json` | all four match |
| Baseline metric reproduction | 24 of 24 within 1e-6 |
| Overflow at 1440 / 1024 / 820 / 400 | zero on the changed pages |

Three test assertions were updated, none weakened:

- the methodology assertion now names the headings the six-section page actually uses, and still
  requires that the page explain both the training and how to read each kind of evidence;
- the overview link assertion accepts the section anchor the link now carries;
- the unknown-pathogen assertion accepts a streamed redirect carried in the body as well as a 307,
  and additionally requires that no candidate list is rendered.

One real defect was found by a test and fixed in the UI rather than in the test: a redesign of
section C had removed the "AI-predicted activity" label from each prediction card, leaving four
percentages without their meaning beside them. The label is back on every card.

## 4. Scientific integrity statement

No result was fabricated. Every metric in every report is read from JSON written by a script in
`scripts/experiments/`. No reference was invented. No model score is presented as a clinical
probability. Internal validation is described as internal everywhere it appears. No computational
structural result is described as demonstrated binding. No future concept is presented as an
implemented product. The known gaps — 7.2% resistance-phenotype coverage, training-data overlap
with screened medicines, registry coverage that is not evidence of effect — are stated on the site
and in these reports rather than smoothed over.

## 5. What a reviewer should look at first

1. `MODEL_PROMOTION_PROPOSAL.md` §3, the reasons not to promote.
2. The conflicting-measurement finding, `MODEL_REFINEMENT_REPORT.md` §3: it is the one finding that
   could change the dataset and therefore every model.
3. `DATABASE_OPTIMIZATION_REPORT.md` §6, the four-step adoption order; step 2 is the one whose
   omission would silently hide newly loaded medicines.
