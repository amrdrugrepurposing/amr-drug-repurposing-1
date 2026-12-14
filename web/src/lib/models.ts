/**
 * The typed contract for a model's recorded provenance and evaluation.
 *
 * Authoritative source: the `model_versions` table, written by the training
 * pipeline (`src/ml/train.py`). Nothing here is typed in by hand: the website
 * reads the row and this module only describes its shape and does arithmetic
 * that can be checked (a bin lookup, an expected calibration error).
 *
 * A score is only ever described with the metrics of the SAME model version
 * that produced it. `modelForScore` enforces that, so a stale card can never be
 * attached to a newer model.
 *
 * Pure and dependency-free (relative imports only) so it runs in tests.
 */

import type { PathogenKey } from "./types";

/** One bin of the stored reliability (calibration) table. */
export interface CalibrationBin {
  lower: number;
  upper: number;
  /** Mean model score of the held-out compounds in the bin. */
  meanScore: number;
  /** Fraction of those compounds that carried an "active" label; null when the bin is empty. */
  observedActive: number | null;
  count: number;
}

export interface HeldOutMetrics {
  n: number;
  nPositive: number;
  nNegative: number;
  /** Share of the held-out set that carried an "active" label. */
  prevalence: number;
  threshold: number;
  rocAuc: number | null;
  prAuc: number | null;
  /** PR-AUC rescaled so that 0 is "no better than the class share". */
  prAucNormalized: number | null;
  brier: number | null;
  balancedAccuracy: number | null;
  sensitivity: number | null;
  specificity: number | null;
  precision: number | null;
  f1: number | null;
  mcc: number | null;
}

export interface CrossValidation {
  nSplits: number;
  rocAuc: { mean: number; std: number } | null;
  prAuc: { mean: number; std: number } | null;
  f1: { mean: number; std: number } | null;
}

export interface ModelRecord {
  version: string;
  pathogenKey: PathogenKey;
  /** Algorithm family as stored, e.g. "random_forest". */
  family: string;
  datasetVersion: string;
  featureVersion: string;
  trainedAt: string;
  validationMethod: string | null;
  splitMethod: string | null;
  randomSeed: number | null;
  nTrain: number | null;
  nValidation: number | null;
  nTest: number | null;
  heldOut: HeldOutMetrics | null;
  crossValidation: CrossValidation | null;
  calibration: CalibrationBin[] | null;
  /** Expected calibration error over the stored bins; null when none are stored. */
  expectedCalibrationError: number | null;
  libraryVersions: Record<string, string>;
  selectionReason: string | null;
}

/** Algorithm family as a reader would say it. Unknown families are shown as stored. */
export function familyLabel(family: string): string {
  const known: Record<string, string> = {
    random_forest: "Random forest",
    extra_trees: "Extremely randomised trees",
    logistic_regression: "Logistic regression",
    linear_svm: "Linear support-vector machine",
    hist_gradient_boosting: "Histogram gradient boosting",
  };
  return known[family] ?? family;
}

/** Weighted mean absolute gap between mean score and observed active rate. */
export function expectedCalibrationError(bins: readonly CalibrationBin[] | null): number | null {
  if (!bins) return null;
  let total = 0;
  let gap = 0;
  for (const b of bins) {
    if (b.count > 0 && b.observedActive !== null) {
      total += b.count;
      gap += b.count * Math.abs(b.meanScore - b.observedActive);
    }
  }
  return total === 0 ? null : gap / total;
}

/**
 * The stored bin a score falls in, or null when no bins are stored. The last
 * bin includes its upper edge so a score of exactly 1 is placed.
 */
export function calibrationBinFor(
  score: number,
  bins: readonly CalibrationBin[] | null,
): CalibrationBin | null {
  if (!bins || bins.length === 0 || Number.isNaN(score)) return null;
  const last = bins.length - 1;
  for (let i = 0; i < bins.length; i++) {
    const b = bins[i];
    if (score >= b.lower && (score < b.upper || (i === last && score <= b.upper))) return b;
  }
  return null;
}

/**
 * The model record to describe a score with, or null.
 *
 * Null when no record exists or when the record is for a different version
 * than the one that produced the score. The caller must then say that the
 * model's evaluation is unavailable rather than quote another version's.
 */
export function modelForScore(
  scoreModelVersion: string,
  registry: readonly ModelRecord[],
  pathogenKey: PathogenKey,
): ModelRecord | null {
  return registry.find((m) => m.pathogenKey === pathogenKey && m.version === scoreModelVersion) ?? null;
}

/** "RF-mrsa-v4" → "v4", for compact display. */
export function shortVersion(version: string): string {
  const m = /-(v\d+)$/.exec(version);
  return m ? m[1] : version;
}
