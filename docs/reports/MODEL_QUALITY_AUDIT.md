# Model quality audit

Date: 2026-12-14. Scope: the four active models. Method: read-only inspection of the repository, `data/amr.sqlite` (`model_versions`, `predictions`, `dataset_members`), the model manifest and the research notes. Nothing was retrained, replaced or promoted.

## Models

| Model | Test n | Share active | ROC-AUC | PR-AUC (normalised) | Brier | ECE (10 bins) |
| --- | --- | --- | --- | --- | --- | --- |
| RF-mrsa-v4 | 913 | 80.0% | 0.959 | 0.990 (0.948) | 0.081 | 0.110 |
| RF-ecoli-v4 | 1,063 | 77.4% | 0.953 | 0.986 (0.940) | 0.071 | 0.058 |
| RF-kpneumoniae-v5 | 840 | 74.2% | 0.975 | 0.991 (0.965) | 0.054 | 0.064 |
| RF-mtb-v5 | 852 | 53.2% | 0.951 | 0.963 (0.922) | 0.110 | 0.183 |

ECE is computed by this project from the stored calibration bins. It is not a stored metric.

## Checks and results

- **Versions.** Repository, manifest and database agree on the four active versions.
- **Artifact integrity.** SHA-256 of each artifact matches `src/updater/model_manifest.json`.
- **Reproducibility.** Library versions at training equal the current environment (Python 3.14.3, scikit-learn 1.9.1, numpy 2.5.3, rdkit 2026.03.6). Seed 42 recorded. A retrain to confirm bit-identical output was not run (not authorised).
- **Features and labels.** Morgan fingerprint, radius 2, 1,024 bits; labels from fixed micromolar thresholds in `docs/research/LABELING.md`.
- **Split.** Scaffold split, one dataset version. Documented train, validation and test counts are stored.
- **Leakage and overlap.** 74 (MRSA), 79 (E. coli), 84 (K. pneumoniae) and 54 (M. tuberculosis) of 1,864 scored medicines per organism are in the model's own training data. Their scores are recall.
- **Class balance.** Held-out sets are 53% to 80% active; published literature over-reports actives.
- **Resistance coverage.** Resistant-strain share of labels: 12.9% (MRSA), 0.0% (E. coli), 13.9% (K. pneumoniae), 1.9% (M. tuberculosis); 7.2% overall.

## Are the percentages probabilities?

No. The random forests have no calibration step (`CalibratedClassifierCV` is used only for the linear SVM). The stored bins show under-confidence in the middle range: for M. tuberculosis, scores near 0.65 were followed by an observed active rate near 1.0; for MRSA, scores near 0.45 by about 0.74. Rank order is good, absolute values are not. The bins come from literature compounds that are 53% to 80% active, so they do not transfer to approved medicines. The interface therefore says "model score".

## Concepts kept apart

- Discrimination: ROC-AUC and PR-AUC on held-out literature data. Documented.
- Calibration: poor to moderate (ECE 0.058 to 0.183). Not corrected.
- Uncertainty per prediction: not stored.
- Clinical effectiveness: not assessed and not assessable here.
- Experimental evidence: laboratory records exist for some medicines; the project ran no laboratory test.

## Missing evidence

External, prospective or laboratory validation; calibration on approved medicines; per-prediction uncertainty; per-prediction explanation; resistance-phenotype performance (no resistant labels for E. coli).

## Recommendation

Keep the models as they are. Describe outputs as model scores. Any change goes through PRD-007.

## Model cards
- `docs/models/MODEL_CARD_RF-ecoli-v4.md`
- `docs/models/MODEL_CARD_RF-kpneumoniae-v5.md`
- `docs/models/MODEL_CARD_RF-mrsa-v4.md`
- `docs/models/MODEL_CARD_RF-mtb-v5.md`
