# Model refinement report

**Date:** 2026-12-15
**Scope:** Task 003, Phase A and B. Local refinement work on the four ACTIVE classifiers.
**Status:** **Exploratory internal evaluation.** Research only; no production model, prediction,
registry row or website score changed. The refinement was measured on an internal hold-out of the
same literature the models were trained on, and the variant reported per pathogen was selected on
that same split, so every improvement below is an upper estimate rather than an expected gain.

All numbers come from the JSON the scripts in `scripts/experiments/` write into
`docs/reports/experiments/`. Nothing here was typed by hand.

---

## 1. What was asked and what was done

The quality audit found two weaknesses worth attacking locally: the scores are not calibrated
probabilities, and nothing in the evidence chain had been reproduced independently of the training
run. Task 003 authorises local refinement and evaluation of the existing classifiers, and forbids
replacing anything in production.

Work done, in order:

1. Froze and verified the baseline (`baseline_snapshot.py`).
2. Audited the dataset the models were trained on (`data_quality.py`).
3. Ran a calibration experiment with three designs, two methods, four pathogens
   (`calibrate.py`).
4. Compared each candidate with its baseline on the same molecules (`compare.py`).
5. Saved the recommended candidates as experimental artifacts with checksums
   (`save_candidates.py`).

Every script opens `data/amr.sqlite` read-only and verifies the four production artifacts against
`src/updater/model_manifest.json` before it runs. A checksum mismatch aborts the run.

## 2. The baseline, verified

The splits were rebuilt from `dataset_members` for dataset `DS-20260921-fe8c6cb8-78df2c` and match
the registry exactly (MRSA 2,953 train / 693 validation / 913 test, and likewise for the others).
The four artifacts were re-scored on their test splits and compared with the stored metrics:

**24 of 24 metrics reproduced to within 1e-6.** The baseline below is the model the site serves.

| Model | Test n | Test active share | ROC-AUC | PR-AUC (prevalence-adjusted) | Balanced accuracy | MCC | Brier | ECE | MCE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RF-mrsa-v4 | 913 | 0.800 | 0.9589 | 0.9483 | 0.8762 | 0.676 | 0.0808 | 0.1100 | 0.2840 |
| RF-ecoli-v4 | 1,063 | 0.774 | 0.9527 | 0.9402 | 0.9084 | 0.775 | 0.0709 | 0.0578 | 0.1928 |
| RF-kpneumoniae-v5 | 840 | 0.742 | 0.9746 | 0.9652 | 0.9017 | 0.783 | 0.0544 | 0.0639 | 0.4852 |
| RF-mtb-v5 | 852 | 0.532 | 0.9514 | 0.9219 | 0.9192 | 0.837 | 0.1097 | 0.1826 | 0.3460 |

The library build matches what was recorded at training time (Python 3.14.3, scikit-learn 1.9.1,
numpy 2.5.3, rdkit 2026.03.6), so the reproduction is not masking a version drift.

## 3. What the data audit found

Checked for the failure modes that would make the evaluation above meaningless.

**Clean:**

- No identical structure appears in more than one split, for any pathogen. The scaffold split holds.
- Every split contains both classes.
- No missing pActivity values, no missing scaffolds, no duplicate canonical SMILES groups.
- 20,258 valid molecules; 238 invalid structures were excluded before training.

**Found, and newly recorded here:**

- **Conflicting measurements within a compound.** Where literature reports disagree, the pipeline
  aggregates pActivity per compound before thresholding, so a compound gets one label. The
  disagreement is real and was not previously quantified:

  | Pathogen | Compounds with conflicting measurements | Of compounds measured | Median spread | Largest spread |
  | --- | --- | --- | --- | --- |
  | MRSA | 320 | 4,559 (7.0%) | 2.70 log units | 9.53 log units |
  | E. coli | 231 | 5,217 (4.4%) | 2.70 | 14.30 |
  | K. pneumoniae | 103 | 4,192 (2.5%) | 2.71 | 6.93 |
  | M. tuberculosis | 88 | 4,259 (2.1%) | 2.50 | 8.00 |

  A spread of 14 log units is not measurement noise; it means two sources describe different things
  under one compound identifier. The aggregation hides that, and the label it produces is
  arbitrary for those compounds.

- **Active share differs sharply between splits.** The scaffold split was not stratified, so for
  K. pneumoniae the training split is 46.8% active and the test split 74.2%; for M. tuberculosis it
  runs the other way, 60.3% to 53.2%. Metrics that depend on prevalence are therefore not
  comparable between splits, which is why the prevalence-adjusted PR-AUC is reported above.

- **Screened-medicine overlap with the training data**, confirmed at 74 (MRSA), 79 (E. coli),
  84 (K. pneumoniae) and 54 (M. tuberculosis) of the 1,864 scored medicines. For those, the score is
  recall, not a prediction. The site already marks this per medicine.

## 4. Refinement attempted

Only calibration. Retraining with different hyperparameters, different features or a different
estimator was out of scope: Task 003 authorises refinement and evaluation of the existing
classifiers, and any new estimator would need independent scientific review before it could mean
anything, which no amount of local work supplies.

Three designs were run so that an in-sample result could not be mistaken for an honest one:

| Variant | Estimator | Calibrator fitted on | Promotable |
| --- | --- | --- | --- |
| A | the production artifact | validation, which it was trained on | No |
| B | refit on TRAIN only | validation | Yes |
| C | `CalibratedClassifierCV`, 5-fold | TRAIN + VALIDATION | Yes |

Isotonic and sigmoid maps for each. All scored once on TEST. Seed 42.

## 5. Outcome

Calibration improved significantly for all four pathogens, and ranking was not damaged. The
measured detail is in `MODEL_CALIBRATION_REPORT.md`, the decision rule and the paired statistics in
`MODEL_COMPARISON_REPORT.md`.

| Pathogen | Chosen variant | ECE before | ECE after | Change (95% paired CI) | ROC-AUC change |
| --- | --- | --- | --- | --- | --- |
| MRSA | C isotonic | 0.1100 | 0.0436 | −0.0664 (−0.0742, −0.0463) | +0.0002, not significant |
| E. coli | C isotonic | 0.0578 | 0.0420 | −0.0158 (−0.0255, −0.0070) | +0.0004, not significant |
| K. pneumoniae | C isotonic | 0.0639 | 0.0420 | −0.0219 (−0.0358, −0.0076) | −0.0014, not significant |
| M. tuberculosis | B isotonic | 0.1826 | 0.1021 | −0.0805 (−0.0897, −0.0698) | −0.0000, not significant |

Artifacts saved, experimental only:

| File | Variant | SHA-256 (first 12) | Test ROC-AUC | Test ECE |
| --- | --- | --- | --- | --- |
| `models/experimental/RFCAL-mrsa-exp1.joblib` | C isotonic | `92aab80e72bd` | 0.9591 | 0.0436 |
| `models/experimental/RFCAL-ecoli-exp1.joblib` | C isotonic | `ec57487d24de` | 0.9531 | 0.0420 |
| `models/experimental/RFCAL-kpneumoniae-exp1.joblib` | C isotonic | `5e1be77dd260` | 0.9732 | 0.0420 |
| `models/experimental/RFCAL-mtb-exp1.joblib` | B isotonic | `364c6fe63211` | 0.9513 | 0.1021 |

Each is recorded in `docs/reports/experiments/experimental_manifest.json` with its checksum, how it
was fitted, its intended use, `review_status: NOT REVIEWED` and its known limitations. None is
registered in `model_versions`, referenced by the update worker, or used for any score on the site.

## 6. What refinement did not fix

Stated plainly, because the improvement above is easy to overstate.

1. **The population problem is untouched.** Every calibration map is fitted on ChEMBL literature
   compounds that are 53–80% active. The site screens approved medicines, a different population
   with an unknown active rate. A probability calibrated on the first is not a probability on the
   second, so the site keeps saying **model score**.
2. **M. tuberculosis is still poorly calibrated** after the best available correction: ECE 0.1021,
   about ten percentage points between score and observed frequency.
3. **Validation is still internal.** A scaffold-split hold-out of the same literature is not
   external validation, and no prospective or laboratory validation exists.
4. **Resistance phenotype is still not modelled.** Coverage is 7.2% overall and 0.0% for E. coli.
5. **No per-prediction explanation exists.** None was produced by this work.
6. **The conflicting-measurement finding is recorded, not resolved.** Fixing it means revisiting
   how labels are aggregated, which changes the dataset and therefore every model: new scope,
   needing scientific review.

## 7. Recommendation

Do not promote anything on this evidence alone. The candidates are better calibrated on a
literature hold-out; that is a narrower claim than the site would need to change a single word of
what it shows. `MODEL_PROMOTION_PROPOSAL.md` sets out what review would have to establish first.
