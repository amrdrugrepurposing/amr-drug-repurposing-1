# PRD-008 — Explainable Research Intelligence

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Implemented: interpretation layer and dossier sections C and D, merged to `master` 2026-12-15 (39 interpretation tests pass). Per-prediction explanation is **not** implemented and is not claimed. Reconciled 2026-12-16 (Task 003C) |
| Related | PRD-007, PRD-009, `docs/reports/EXPLAINABILITY_IMPLEMENTATION_REPORT.md` |

## 2. Executive summary
Every displayed prediction is accompanied by deterministic, source-linked answers that place it: what was evaluated, what the number is, which model, whether the medicine was in training, what supports it, what is missing, what limits it and what it cannot show.

## 3. Prediction interpretation requirements
- Implemented in `web/src/lib/interpretation.ts` as templates filled from stored values. No network call and no generative model.
- Ten answers per prediction; each tagged with the kind of statement it is.
- Same input gives the same text. Tests pin this.

## 4. Plain-language communication
Level 1 uses plain words: a model score is a research signal, not a result about patients. A high score is never presented as proof of effect.

## 5. Evidence provenance
Statements carry their source (FDA, WHO ATC, DailyMed, ChEMBL, ClinicalTrials.gov). Sources without a page are named and not linked.

## 6. Technical transparency
Level 3 shows model family, version, features, dataset, split, recorded metrics, calibration bins and library versions, each from the stored record, with links to model cards and `/methodology`.

## 7. Medical information presentation
Approved indications, WHO therapeutic group and FDA class are shown as documented knowledge. No mechanism, dosing, off-label or treatment guidance is generated.

## 8. Missing-data behaviour
Unavailable means "unavailable". "Not yet checked", "none found" and "could not load" are different states and are worded differently. No explanation is shown when none is stored; the platform says it cannot establish why the model gave that score.

## 9. Scientific integrity requirements
Never fabricate a number or a source. Never invent a prediction explanation. Never present recall as validation. Never imply approval for a new indication. Never hide an evidence gap.

## 10. Data contract for future explanation metadata
If a validated explanation artifact is ever added it needs: a typed record keyed by (molecule, model version), its authoritative source, its validation evidence, and a check that its model version equals the prediction's. Records for older versions are never attached to newer predictions. No such table exists; none has been created.

## 11. Acceptance criteria
A non-technical reader can state what a score means; every statement is traceable to a stored value; tests cover recall labelling, missing metadata, version consistency and study-status interpretation.

## 12. Open questions
Which explanation methods, if any, can be validated for fingerprint random forests? Should uncertainty be reported per prediction?
