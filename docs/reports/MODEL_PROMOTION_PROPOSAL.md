# Model promotion proposal

**Date:** 2026-12-15
**Subject:** The four experimental calibrated candidates, `RFCAL-<pathogen>-exp1`.
**Proposal:** **Do not promote.** Submit them for independent scientific review, and leave
production, the website wording and the model registry exactly as they are.

This document is a request for a decision. It does not authorise one, and nothing in Task 003
authorises a production model replacement, a production prediction update or a production database
write.

---

## 1. What is being proposed for review

| Artifact | Replaces, if ever promoted | Variant | SHA-256 (first 12) | Status |
| --- | --- | --- | --- | --- |
| `models/experimental/RFCAL-mrsa-exp1.joblib` | RF-mrsa-v4 | C isotonic | `92aab80e72bd` | NOT REVIEWED |
| `models/experimental/RFCAL-ecoli-exp1.joblib` | RF-ecoli-v4 | C isotonic | `ec57487d24de` | NOT REVIEWED |
| `models/experimental/RFCAL-kpneumoniae-exp1.joblib` | RF-kpneumoniae-v5 | C isotonic | `5e1be77dd260` | NOT REVIEWED |
| `models/experimental/RFCAL-mtb-exp1.joblib` | RF-mtb-v5 | B isotonic | `364c6fe63211` | NOT REVIEWED |

Full records, including intended use and known limitations, are in
`docs/reports/experiments/experimental_manifest.json`.

## 2. The case for them

On the frozen test split, calibration improves significantly for all four pathogens, by a margin
larger than the paired bootstrap interval of the difference, and ranking does not fall:
ECE 0.1100 → 0.0436 (MRSA), 0.0578 → 0.0420 (E. coli), 0.0639 → 0.0420 (K. pneumoniae),
0.1826 → 0.1021 (M. tuberculosis). The evidence and the method are in
`MODEL_CALIBRATION_REPORT.md` and `MODEL_COMPARISON_REPORT.md`, reproducible from
`scripts/experiments/`.

## 3. The case against promoting them now

1. **The calibration does not transfer to the population being screened.** The maps are fitted on
   ChEMBL literature compounds that are 53–80% active. The site scores approved medicines, whose
   active rate is unknown and certainly different. A probability calibrated on one population is not
   a probability on another, and there is no labelled sample of the screened population to re-fit or
   check on. **This alone blocks promotion**: the only user-visible benefit of calibration would be
   the right to call the number a probability, and that right is exactly what the evidence does not
   confer.
2. **Validation remains internal.** A scaffold hold-out of the training literature is not external
   validation. No prospective or laboratory validation exists.
3. **M. tuberculosis is still poorly calibrated** at ECE 0.1021.
4. **MCE rose for K. pneumoniae** (0.4852 → 0.5818): the average improved while the worst bin got
   worse.
5. **A label-quality question is open.** Up to 7.0% of measured compounds per pathogen carry
   conflicting literature measurements, with spreads up to 14.3 log units, resolved by aggregation.
   That affects baseline and candidate alike, but it is unresolved, and promoting a model is a poor
   moment to leave it unresolved.
6. **The winning variant was chosen on the split it is reported on.** Six variants per pathogen
   were scored on the test split and the best was taken, so the reported improvement is the maximum
   of six and an upper estimate of the real one. `MODEL_COMPARISON_REPORT.md` §5.
7. **No ranking equivalence was demonstrated.** The ROC-AUC results show only that this test could
   not separate the change from noise; no equivalence test was run and no margin was set.
8. **No independent reviewer has seen any of this.** The experiment, the metrics and this proposal
   were all produced by the same work.

## 4. What review would have to establish

Promotion should be reconsidered only if a reviewer who did not run the experiment can confirm all
of the following:

- The calibration experiment is sound, the in-sample variant is correctly excluded, and the paired
  bootstrap is the right test for the claim.
- There is a defensible reason to believe the calibration holds, or is harmless, on the
  approved-medicine population; or the site's wording is changed so that nothing claims it does.
- The conflicting-measurement finding either does not change the labels materially, or is fixed
  first and every affected model is retrained.
- The change in what readers see is stated in advance: which numbers move, by how much, and which
  medicines change position in any list.
- A rollback is defined: the production artifacts, their checksums and the registry rows to restore.

## 5. If promotion is ever approved

Not authorised by Task 003. Recorded so the path is explicit, not so it can be taken:

1. Owner approval in writing, plus a named scientific reviewer's sign-off.
2. Register new versions in `model_versions`; never overwrite an artifact in place.
3. Keep the previous ACTIVE versions retrievable, with checksums, for rollback.
4. Re-score with the update worker as a separate, reviewed step, not as part of promotion.
5. Re-check every wording rule in `web/src/lib/science.ts` before anything reaches readers;
   calibration does not relax a single one of them.

## 6. Decision requested

Approve **review**, not promotion. Until review concludes, the four production models stay ACTIVE,
the experimental artifacts stay out of the registry and off the site, and every score shown to a
reader remains labelled a **model score**.
