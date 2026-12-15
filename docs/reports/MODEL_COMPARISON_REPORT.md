# Model comparison report

**Date:** 2026-12-15
**Question:** Is any experimental candidate measurably better than the model now in production, and
is the difference larger than the noise in a single test split?
**Status:** Research only. Nothing in production was changed.

Numbers come from `docs/reports/experiments/comparison.json`, written by
`scripts/experiments/compare.py`.

---

## 1. How candidates were compared

Both baseline and candidate score the same test molecules, so the comparison is paired. Unpaired
confidence intervals on each model separately would overlap for every pathogen here and would say
nothing; the bootstrap is therefore run on the **difference** per resample.

- 2,000 bootstrap resamples of the test molecules, seed 42.
- Each resample recomputes baseline and candidate metrics on the same drawn molecules and stores
  candidate minus baseline.
- A change is called significant when the 95% percentile interval of that difference excludes zero.

**Variants A_isotonic and A_sigmoid are excluded from every recommendation.** Their calibration map
is fitted on the validation split, which the production estimator was refit on, so their test
figures are optimistic by construction. They are reported in `MODEL_CALIBRATION_REPORT.md` only to
show what that shortcut costs.

## 2. The decision rule

A candidate is recommended for review when **both** hold:

1. ECE improves, and the 95% paired interval of the ECE change excludes zero.
2. Ranking does not fall significantly: the 95% paired interval of the ROC-AUC change either
   contains zero or lies above it.

Rule 2 is the brake. Isotonic and sigmoid maps are monotone and cannot reorder compounds, so a
significant ranking drop means the estimator itself changed, which happens in variant B where it is
refit on the training split alone, with less data.

Recommending is not promoting. It means the candidate is worth an independent reviewer's time.

## 3. Results

Recommended candidate per pathogen, against the production baseline:

| Pathogen | Candidate | ECE before → after | ECE change (95% paired CI) | Significant | ROC-AUC change (95% paired CI) | Significant |
| --- | --- | --- | --- | --- | --- | --- |
| MRSA | C isotonic | 0.1100 → 0.0436 | −0.0664 (−0.0742, −0.0463) | yes | +0.0002 | no |
| E. coli | C isotonic | 0.0578 → 0.0420 | −0.0158 (−0.0255, −0.0070) | yes | +0.0004 | no |
| K. pneumoniae | C isotonic | 0.0639 → 0.0420 | −0.0219 (−0.0358, −0.0076) | yes | −0.0014 | no |
| M. tuberculosis | B isotonic | 0.1826 → 0.1021 | −0.0805 (−0.0897, −0.0698) | yes | −0.0000 | no |

Other metrics of the recommended candidates on the same test split:

| Pathogen | Test n | ROC-AUC | PR-AUC (prevalence-adjusted) | Brier | ECE | MCE |
| --- | --- | --- | --- | --- | --- | --- |
| MRSA | 913 | 0.9591 | 0.9483 | 0.0708 | 0.0436 | 0.3660 |
| E. coli | 1,063 | 0.9531 | 0.9416 | 0.0685 | 0.0420 | 0.2683 |
| K. pneumoniae | 840 | 0.9732 | 0.9627 | 0.0576 | 0.0420 | 0.5818 |
| M. tuberculosis | 852 | 0.9513 | 0.8997 | 0.0819 | 0.1021 | 0.4375 |

## 4. Reading the results honestly

- **The gain is in calibration, not in discrimination.** ROC-AUC moves by at most 0.0014 in either
  direction and no movement is distinguishable from noise. Nobody should read these candidates as
  better at finding actives.
- **"Not significant" is not "equivalent".** Every ranking result above says only that this test
  could not separate the change from sampling noise on this split. No equivalence test was run, no
  equivalence margin was set in advance, and a test with this sample size would miss a small real
  change. Read those rows as *not shown to differ*, never as *shown to be the same*.
- **Brier improves for MRSA (0.0808 → 0.0708) and M. tuberculosis (0.1097 → 0.0819)** and changes
  little elsewhere, which is what a calibration-only change should do.
- **MCE stays high everywhere, and rises for K. pneumoniae (0.4852 → 0.5818).** Mean calibration
  error improved while the single worst bin got worse. Those worst bins hold few molecules, but the
  figure is reported rather than dropped: calibration is better on average, not uniformly.
- **M. tuberculosis is the largest improvement and still the worst result.** 0.1021 after
  correction is not a calibrated model.
- **MRSA takes variant C, M. tuberculosis variant B.** Nothing general follows from that: it is
  which design happened to win on one test split of one dataset.

## 5. The candidate was chosen on the split it is reported on

Six variants per pathogen were scored on the test split, and the one with the best result was
recommended. The reported figure for the chosen variant is therefore the maximum of six, which is
optimistic: part of the measured improvement can be the selection itself rather than the method.
The effect is bounded here — all six variants improved ECE for MRSA and M. tuberculosis, and the
paired intervals are wide of zero — but the honest reading is that the *size* of the improvement is
an upper estimate, and that choosing between variants on the same split it is reported on is a
design weakness, not a detail. A clean answer needs a third split, or a repeat on data neither the
estimator nor the selection has seen. Neither exists for this dataset.

The same caveat applies to the choice of C for three pathogens and B for M. tuberculosis: that
split was made by the test split, so it carries no general claim.

## 6. What this comparison cannot settle

The test split is a scaffold hold-out of the same ChEMBL literature the models were trained on. A
paired bootstrap measures sampling noise within that split. It cannot measure:

- whether the result holds on any other chemical population, including the approved medicines the
  site actually screens, whose active rate is unknown;
- whether the labels are right, given the conflicting-measurement finding in
  `MODEL_REFINEMENT_REPORT.md`;
- anything about resistant phenotypes, which no split in this dataset describes.

So the comparison answers its own question and no larger one: on this dataset, these candidates are
better calibrated, by more than the noise, without a ranking cost.

## 7. Recommendation

Carry all four candidates into independent scientific review as experimental artifacts, with the
limits above attached. Do not promote, do not rescore medicines, and do not change any wording on
the site. `MODEL_PROMOTION_PROPOSAL.md` lists what review would have to establish.
