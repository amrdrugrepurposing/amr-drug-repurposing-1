# Model calibration report

**Date:** 2026-12-15
**Scope:** The four ACTIVE production classifiers, on the frozen dataset version `DS-20260921-fe8c6cb8-78df2c`.
**Status:** **Exploratory internal evaluation.** Local research on a frozen dataset, scored on an
internal hold-out of the same literature. It is not a validation study, not an external evaluation,
and not a basis for any claim about performance in use. No production model, prediction, registry
row or website score was changed.

Everything below comes from `docs/reports/experiments/calibration.json`, `comparison.json` and
`baseline_snapshot.json`, which the scripts in `scripts/experiments/` write. No number here was
typed by hand.

---

## 1. The question

`MODEL_QUALITY_AUDIT.md` concluded that the percentages the site shows are **model scores** rather
than calibrated probabilities: the models rank well but the number itself does not mean "this share
of compounds at this score were active". This report asks whether that can be fixed on the evidence
available, and what a fix would and would not buy.

## 2. What the production scores are

A score is what `RandomForestClassifier.predict_proba` returns: the mean over the 500 trees of each
tree's predicted class probability, which is the class distribution of the leaf the fingerprint falls
into. It is not a count of tree votes, and with `class_weight='balanced'` those leaf distributions are
weighted by class. Nothing in
the production training pipeline maps that fraction onto an observed frequency: `CalibratedClassifierCV`
is applied only to the linear SVM candidate, never to the random forests that were promoted.

Re-scoring the four production artifacts today reproduced every stored test metric to within 1e-6
(24 of 24 metrics), so the baseline below is the same model the site is serving.

| Model | Test n | Active share | ROC-AUC | ROC-AUC 95% CI | Brier | ECE (10 bins) |
| --- | --- | --- | --- | --- | --- | --- |
| RF-mrsa-v4 | 913 | 80.0% | 0.9589 | 0.9457 to 0.9700 | 0.0808 | 0.1100 |
| RF-ecoli-v4 | 1,063 | 77.4% | 0.9527 | 0.9407 to 0.9652 | 0.0709 | 0.0578 |
| RF-kpneumoniae-v5 | 840 | 74.2% | 0.9746 | 0.9638 to 0.9834 | 0.0544 | 0.0639 |
| RF-mtb-v5 | 852 | 53.2% | 0.9514 | 0.9355 to 0.9660 | 0.1097 | 0.1826 |

ECE is the count-weighted mean gap between the mean score in a bin and the observed active rate in
that bin. It is computed by this project; the training pipeline stores no calibration metric.

## 3. Experiment design

The production models were refit on TRAIN+VALIDATION before their final test evaluation, so the
validation split is **in-sample** for them. Fitting a calibration map on that split and reporting the
result would be optimistic by construction. Three variants were therefore run and are reported apart:

| Variant | Estimator | Calibrator fitted on | Promotable |
| --- | --- | --- | --- |
| A, in-sample | the production artifact | validation, which it was trained on | No. Reported only for contrast |
| B, honest hold-out | refit on TRAIN only, production hyperparameters | validation, untouched by that fit | Yes |
| C, internal CV | `CalibratedClassifierCV`, 5-fold over TRAIN+VALIDATION | the same data production was fitted on | Yes |

Both isotonic and sigmoid (Platt) maps were fitted. Every variant was scored once on the TEST split,
which none of them is fitted on. Seed 42 throughout.

## 4. Results

Test-split calibration error, production against the best map of each variant:

| Pathogen | Production ECE | A isotonic | B isotonic | B sigmoid | C isotonic | C sigmoid |
| --- | --- | --- | --- | --- | --- | --- |
| MRSA | 0.1100 | 0.0411 | 0.0346 | 0.0367 | **0.0436** | 0.0451 |
| E. coli | 0.0578 | 0.0670 | 0.0499 | 0.0432 | **0.0420** | 0.0422 |
| K. pneumoniae | 0.0639 | 0.0751 | 0.0537 | 0.0316 | **0.0420** | 0.0442 |
| M. tuberculosis | 0.1826 | 0.0859 | **0.1021** | 0.1156 | 0.1213 | 0.1103 |

Bold marks the variant the paired comparison recommends for that pathogen; the reasoning is in
`MODEL_COMPARISON_REPORT.md`.

Paired bootstrap of the difference between the recommended candidate and production, 2,000
resamples on the same test molecules:

| Pathogen | Candidate | ECE change | 95% CI of the change | Significant | ROC-AUC change | Significant |
| --- | --- | --- | --- | --- | --- | --- |
| MRSA | C isotonic | −0.0664 | −0.0742 to −0.0463 | yes | +0.0002 | no |
| E. coli | C isotonic | −0.0158 | −0.0255 to −0.0070 | yes | +0.0004 | no |
| K. pneumoniae | C isotonic | −0.0219 | −0.0358 to −0.0076 | yes | −0.0014 | no |
| M. tuberculosis | B isotonic | −0.0805 | −0.0897 to −0.0698 | yes | −0.0000 | no |

## 5. What this shows

0. **Everything below is exploratory.** The designs, the methods and the winning variant were all
   chosen while looking at the same test split they are reported on, so the measured sizes are
   upper estimates. See `MODEL_COMPARISON_REPORT.md` §5.
1. **Calibration can be improved, measurably.** For all four pathogens the improvement is larger
   than the paired bootstrap interval of the difference, so it is not an artefact of which molecules
   landed in the test split.
2. **Ranking is not damaged by the recommended candidates.** None of the four ROC-AUC changes is
   significant, which is expected: isotonic and sigmoid maps are monotone, so they cannot reorder
   compounds. Where ranking did fall significantly, it was because the estimator was refitted on
   less data (variant B, train only), not because of calibration.
3. **Variant A behaves as predicted.** For E. coli and K. pneumoniae, fitting the map on data the
   estimator had already seen made calibration *worse* on the test split. It is not a shortcut.
4. **M. tuberculosis remains poorly calibrated even after the best available correction.** 0.1021 is
   an improvement on 0.1826, but it is still a gap of about ten percentage points between score and
   observed frequency. For that model, calibration is improved, not achieved.

## 6. What this does not show, and why the wording on the site does not change

The decisive limitation is **not** the mapping. It is the population the mapping is fitted on.

Every calibration map here is fitted on held-out ChEMBL literature compounds whose active share is
53 to 80 per cent. The site scores approved medicines, a population with a different and unmeasured
active rate, and a different chemical distribution. A probability calibrated to the first population
is not a probability in the second. Calibration under distribution shift is not transferable, and no
labelled sample of the screened population exists to re-fit or check it on.

Therefore:

- The output stays **"model score"** on every page.
- No output is labelled a clinical confidence, a probability of successful treatment, or a
  probability of activity in a patient.
- The improvement is recorded as a property measured on a literature hold-out, which is what it is.

The other limits from the audit are untouched by this work: validation is internal only, resistance
phenotype coverage is 7.2 per cent overall, part of the screened library sits in the training data,
and no per-prediction explanation exists.

## 7. Reproducing this

```bash
./.venv/Scripts/python.exe -m scripts.experiments.baseline_snapshot
./.venv/Scripts/python.exe -m scripts.experiments.calibrate
./.venv/Scripts/python.exe -m scripts.experiments.compare
./.venv/Scripts/python.exe -m scripts.experiments.summarize
```

Python 3.14.3, scikit-learn 1.9.1, numpy 2.5.3, scipy 1.18.1, rdkit 2026.03.6, joblib 1.6.0: the
same library build recorded against the production models at training time. The scripts open the
database read-only and verify every production artifact against its manifest checksum before
running; a mismatch stops the run.

## 8. Recommendation

Calibration is a real, measured weakness with a real, measured remedy, and the remedy does not cost
ranking. It is still not enough to change what the site claims, because the calibrated population is
not the screened population. See `MODEL_PROMOTION_PROPOSAL.md`: the proposal is to review, not to
deploy.
