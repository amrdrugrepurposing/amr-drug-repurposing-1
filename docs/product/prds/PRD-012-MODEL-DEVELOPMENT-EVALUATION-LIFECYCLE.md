# PRD-012 — Model Development, Evaluation and Lifecycle Management

**Status:** Governance rules written, not yet adopted as a gate. The four production models are unchanged; four experimental candidates are review-required. Roadmap priority 6. Reconciled 2026-12-16 (Task 003C).

## 1. Executive summary
This PRD sets the rules a model in this project must follow from first experiment to retirement. It exists because the four classifiers in production were trained, evaluated and promoted with no written gate between those steps, and because Task 003 produced four experimental candidates that must not reach readers without one. It is documentation and governance only: it approves no model, promotes nothing, and authorises no production write.

## 2. Scope
The four therapeutic-activity classifiers, any future classifier, and any calibration or post-processing layer applied to their output. Docking engines are covered by PRD-011, which defers to the evaluation rules here.

## 3. Definitions
**Experimental**: an artifact produced by local work, stored under `models/experimental/`, recorded in `docs/reports/experiments/experimental_manifest.json`, not registered in `model_versions`, not referenced by the update worker, never used for a score shown to a reader.
**Candidate**: an experimental artifact submitted for independent review.
**Active**: the version in `model_versions` with status ACTIVE whose scores the site serves.
**Retired**: a version kept in the database with its artifact and checksum, no longer serving scores.
A model is never edited in place; a change produces a new version.

## 4. Lifecycle stages
1. **Proposal** — what weakness is being addressed, and what evidence would show it was addressed.
2. **Experiment** — run locally against a frozen dataset version, read-only on the research database.
3. **Evaluation** — metrics defined before the run, computed once on a split the model was not fitted on.
4. **Comparison** — against the current ACTIVE model, paired on the same molecules.
5. **Governance record** — an experimental model card, with limitations, written before review is requested.
6. **Independent scientific review** — by someone who did not run the experiment.
7. **Owner approval** — in writing, for promotion specifically, not for the experiment.
8. **Promotion** — register a new version; never overwrite an artifact.
9. **Re-scoring** — a separate, reviewed step after promotion.
10. **Retirement** — the replaced version keeps its artifact, checksum and registry row for rollback.

Stages 6 to 10 are not authorised by Task 003.

## 5. Dataset requirements
Every experiment names the `dataset_version` it used and rebuilds its splits from `dataset_members`, so the split is the one the production model saw. A split must contain both classes. No molecule structure may appear in more than one split. The active share of each split is reported, because a scaffold split is not stratified and the splits in `DS-20260921-fe8c6cb8-78df2c` differ by up to 27 percentage points.

## 6. Data quality requirements
Before an experiment is reported, the dataset is audited for: duplicate structures across splits, missing activity or scaffold values, invalid structures, and compounds whose measurements disagree. Conflicting measurements are reported with their count and spread, never silently aggregated away. Overlap between the training data and the medicines the site screens is reported per pathogen, and such medicines are marked on the site as recall rather than prediction.

## 7. Evaluation requirements
Reported for every model, on the test split, computed once:

- discrimination: ROC-AUC, and PR-AUC adjusted for prevalence, since the splits differ in prevalence;
- calibration: Brier score, expected calibration error and maximum calibration error over ten equal-width bins, with the bin table retained;
- operating behaviour at the threshold in use: balanced accuracy, sensitivity, specificity, MCC;
- uncertainty: percentile bootstrap confidence intervals, and for a comparison the paired bootstrap of the difference;
- the number of molecules the metrics were computed on.

A metric computed on data the model was fitted on is labelled in-sample and may not support a recommendation.

## 8. Comparison requirements
A candidate is compared with the ACTIVE model on the same molecules, by bootstrapping the difference. A change counts only if the 95% interval of the difference excludes zero. An improvement in one metric does not excuse a significant loss in another; the trade must be stated.

## 9. Reproducibility requirements
Every experiment records: the dataset version, the feature version, the random seed, the library versions, the artifact checksums it verified before running, and the exact commands that reproduce it. A production artifact whose checksum does not match `src/updater/model_manifest.json` aborts the run. Re-scoring a production model must reproduce its stored metrics within 1e-6; a mismatch is a stop, not a note.

## 10. Honest reporting requirements
A failed refinement is reported as a failure. A result that does not transfer to the population the site screens is reported as not transferring. A score is called a **model score** until there is evidence it is a calibrated probability **for the population it is applied to**; calibration measured on a different population does not earn the word probability. Nothing may be described as clinical confidence, efficacy, or a probability that a patient responds. Internal validation is never described as independent.

## 11. Governance record for each model
A model card, in the database or in `docs/reports/`, carrying: version, status, dataset and feature versions, training date, hyperparameters, seed, library versions, evaluation metrics with intervals, calibration status, training-data overlap with screened medicines, known limitations, review status, artifact checksum, and what the model may not be used for.

## 12. Promotion gates
All of: evaluation complete to section 7; comparison significant to section 8; reproducible to section 9; model card written to section 11; independent scientific review passed; owner approval in writing; rollback plan naming the artifacts and registry rows to restore; a statement of what readers will see change, written before the change.

## 13. Rollback
The previous ACTIVE artifact, its checksum and its registry row stay retrievable. Rollback restores the registry row and re-scores from the previous artifact. A promotion whose rollback has not been described is not approved.

## 14. What this PRD forbids
Promoting a model on in-sample evidence. Overwriting an artifact. Registering a version without a model card. Changing production scores as a side effect of an experiment. Describing a model score as a clinical probability. Reporting only the metrics that improved.

## 15. Acceptance criteria
Every ACTIVE model has a governance record to section 11. Every experimental artifact is listed in the experimental manifest with its limitations and review status. Every promotion since this PRD has a written review and approval. Every reported comparison states its uncertainty.

## 16. Current state against this PRD
The four ACTIVE models have registry records and published evaluation metrics, and their checksums verify. They were promoted before these gates existed, and no independent scientific review of them exists. The four experimental candidates from Task 003 (`RFCAL-<pathogen>-exp1`) satisfy sections 5 to 11 and sit at stage 6, awaiting review; see `docs/reports/MODEL_PROMOTION_PROPOSAL.md`.

## 17. Related
PRD-007 (model quality and governance), PRD-008 (explainability), PRD-011 (docking engines), `docs/reports/MODEL_QUALITY_AUDIT.md`, `docs/reports/MODEL_REFINEMENT_REPORT.md`, `docs/reports/MODEL_CALIBRATION_REPORT.md`, `docs/reports/MODEL_COMPARISON_REPORT.md`, `docs/reports/MODEL_PROMOTION_PROPOSAL.md`.
