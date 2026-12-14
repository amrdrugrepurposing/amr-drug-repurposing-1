# Model card: RF-mrsa-v4

Generated from the stored `model_versions` record on 2026-12-14 (read-only). Every number below is read from that record; none is estimated. Interpretation rules are in `web/src/lib/interpretation.ts` and the audit is in `docs/reports/MODEL_QUALITY_AUDIT.md`.

## Summary

| Field | Value |
| --- | --- |
| Model version | RF-mrsa-v4 |
| Organism | MRSA (methicillin-resistant Staphylococcus aureus) |
| Algorithm | random_forest |
| Feature representation | morgan-r2-1024-v1 (Morgan fingerprint, radius 2, 1,024 bits) |
| Training dataset | DS-20260921-fe8c6cb8-78df2c |
| Trained | 2026-09-21T13:19:29+00:00 |
| Validation method | scaffold split + 5-fold CV on train |
| Split | scaffold, random seed 42 |
| Rows (train / validation / test) | 2953 / 693 / 913 |
| Library versions | python 3.14.3, numpy 2.5.3, scikit-learn 1.9.1, rdkit 2026.03.6, platform Windows-11-10.0.26200-SP0 |

## Intended use

To rank approved medicines for further laboratory investigation against one bacterial species. The output is a **model score** between 0 and 1. It is not a calibrated probability, not a probability that a patient responds, and not evidence of clinical effectiveness.

## Not intended for

Treatment, dosing or prescribing decisions. Predicting activity against resistant strains. Explaining why a molecule scored as it did (no per-prediction explanation exists). Comparing scores between organisms as if they shared a scale.

## Training data

Laboratory activity records from ChEMBL, labelled active or inactive with fixed micromolar thresholds (`docs/research/LABELING.md`). Published literature over-reports active compounds, so the training labels lean active.

## Documented performance (held-out, scaffold split, same literature source)

| Metric | Value |
| --- | --- |
| Held-out compounds | 913 |
| Share labelled active | 0.800 |
| ROC-AUC | 0.959 |
| PR-AUC | 0.990 (normalised 0.948) |
| Brier score | 0.081 |
| Balanced accuracy | 0.876 |
| Sensitivity / specificity | 0.878 / 0.874 |
| Cross-validation ROC-AUC | 0.949 ± 0.004 |
| Expected calibration error (10 bins, computed by this project from the stored bins) | 0.110 |

## Calibration

The random forest has no calibration step. Expected calibration error is 0.110. The stored reliability bins show systematic under- and over-confidence by score range, so the score must be described as a model score. The bins come from literature compounds with a high share of actives and do not transfer to approved medicines.

## Coverage in the current database

1,864 approved medicines carry a score from this version. 74 of them are in the model's own training data, so their scores are recall, not independent predictions.

## Limitations

- Validation is internal. No external, prospective or laboratory validation exists.
- Species-level labels: resistant-strain evidence is thin (see `docs/research/LIMITATIONS.md`).
- Discrimination on held-out literature data does not establish performance on approved medicines.
- No per-prediction uncertainty or explanation is stored.
- Any change to this model needs the review gates in PRD-007.

## Reproducibility

Artifact checksum matches `src/updater/model_manifest.json` (checked 2026-12-14). Libraries at training equal the current environment.
