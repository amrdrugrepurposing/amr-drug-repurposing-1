# PRD-007 — Model Quality and Governance

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Findings documented 2026-12-14; gates proposed, not yet adopted. Lifecycle rules now live in PRD-012; four experimental calibrated candidates exist and are **review-required**, not promoted. Reconciled 2026-12-16 (Task 003C) |
| Related | PRD-008, PRD-010, PRD-011, `docs/reports/MODEL_QUALITY_AUDIT.md`, `docs/models/` |

## 2. Executive summary
Four random-forest models produce the percentages the website shows. This PRD records what is and is not known about their quality, and sets the review gates any future model change must pass. It does not change, retrain or promote any model.

## 3. Existing model quality findings
Source: stored `model_versions` records, read-only, 2026-12-14. Full numbers are in the audit report and the four model cards.
- Active models: RF-mrsa-v4, RF-ecoli-v4, RF-kpneumoniae-v5, RF-mtb-v5. All random forests on `morgan-r2-1024-v1`, trained 2026-09-21 on one dataset version, scaffold split, seed 42.
- Discrimination on held-out data is high (ROC-AUC 0.951 to 0.975).
- **The scores are not calibrated probabilities.** Expected calibration error from the stored bins is 0.058 (E. coli), 0.064 (K. pneumoniae), 0.110 (MRSA), 0.183 (M. tuberculosis). There is no calibration step.
- Validation is internal only: a held-out split of the same literature data. No external, prospective or laboratory validation exists.
- Resistant-strain labels are 12.9%, 0.0%, 13.9% and 1.9% of labels (MRSA, E. coli, K. pneumoniae, M. tuberculosis): scores describe species.
- 74, 79, 84 and 54 of 1,864 scored medicines per organism are in the model's own training data (recall).
- No per-prediction explanation and no per-prediction uncertainty are stored.

## 4. Requirements
1. Describe model output as a "model score" everywhere until calibration is demonstrated on data representative of approved medicines.
2. Keep discrimination, calibration, uncertainty, clinical effectiveness and experimental evidence as separate concepts in every interface and document.
3. Every model has a model card generated from its stored record.
4. Every score is described only with the metrics of its own model version. A stale record is never attached to a newer version.
5. Training-data membership is shown for every prediction.

## 5. Validation requirements for any new or changed model
- A pre-registered evaluation plan before training.
- Scaffold-split and, where possible, time-split or external test sets.
- Calibration reported with reliability bins and a calibration method evaluated on held-out data.
- Leakage and overlap check against the medicines to be scored.
- Performance reported per organism and, where data exists, per resistance phenotype.
- At least one validation source independent of the training literature before any claim of generalisation.

## 6. Reproducibility and versioning
Pinned library versions, dataset version, feature version, seed and artifact checksum are stored with each model. A new version never overwrites an old one. Old versions stay in the database for provenance.

## 7. Promotion approval requirements and scientific review gates
1. Evidence package: card, audit, calibration, overlap analysis.
2. Independent scientific reviewer signs off in writing.
3. Owner approval to promote.
4. Promotion is a separate, logged action. The website reads only ACTIVE versions.
5. Rollback path documented before promotion.

## 8. Non-goals
Automatic retraining. Replacing models during interface work. Any claim of clinical effectiveness.

## 9. Acceptance criteria
Cards exist for all active models; the website shows score, version, training status and limits together; a model change cannot reach the site without passing section 7.

## 10. Open questions
Is a calibrated model (isotonic or Platt) justified given the biased label set? What external dataset can serve as independent validation? Can a validated per-prediction explanation method be adopted?

## 11. Related
PRD-008 (explainability), PRD-010 (vision), PRD-011 (GPU docking infrastructure).
