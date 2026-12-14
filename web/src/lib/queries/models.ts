import "server-only";

/**
 * The active models' recorded provenance and evaluation, read from
 * `model_versions`. Nothing is computed here beyond parsing the stored JSON and
 * the expected calibration error over the stored bins.
 *
 * Missing fields stay null. A model with no stored held-out metrics yields
 * `heldOut: null`, never zeros.
 */

import { query, toNum } from "@/lib/db/client";
import { expectedCalibrationError, type CalibrationBin, type ModelRecord } from "@/lib/models";
import type { PathogenKey } from "@/lib/types";

type Json = Record<string, unknown>;

function parse(value: unknown): Json | null {
  // Postgres returns jsonb columns already parsed; SQLite returns text.
  if (value && typeof value === "object") return value as Json;
  if (typeof value !== "string" || value === "None" || value === "") return null;
  try {
    const v = JSON.parse(value);
    return v && typeof v === "object" ? (v as Json) : null;
  } catch {
    return null;
  }
}

const f = (o: Json | null | undefined, k: string): number | null => {
  const v = o?.[k];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};

function meanStd(o: unknown): { mean: number; std: number } | null {
  if (!o || typeof o !== "object") return null;
  const m = f(o as Json, "mean");
  const s = f(o as Json, "std");
  return m === null || s === null ? null : { mean: m, std: s };
}

function bins(curves: Json | null): CalibrationBin[] | null {
  const raw = curves?.calibration;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: CalibrationBin[] = [];
  for (const b of raw as Json[]) {
    const lower = f(b, "bin_lower");
    const upper = f(b, "bin_upper");
    const mean = f(b, "mean_predicted");
    const count = f(b, "count");
    if (lower === null || upper === null || mean === null || count === null) return null;
    out.push({ lower, upper, meanScore: mean, observedActive: f(b, "observed_frequency"), count });
  }
  return out;
}

export async function getActiveModels(): Promise<ModelRecord[]> {
  const rows = await query<Record<string, unknown>>(`
    select model_version, pathogen_key, model_type, dataset_version, feature_version,
           training_date, validation_method, split_method, random_seed,
           n_train, n_validation, n_test, metrics_json, cv_metrics_json,
           curves_json, library_versions, selection_reason
      from model_versions
     where status = 'ACTIVE'
     order by pathogen_key
  `);

  return rows.map((r) => {
    const m = parse(r.metrics_json);
    const cv = parse(r.cv_metrics_json);
    const cvInner = (cv?.cv as Json | undefined) ?? null;
    const calibration = bins(parse(r.curves_json));
    const libs = parse(r.library_versions) ?? {};
    return {
      version: String(r.model_version),
      pathogenKey: String(r.pathogen_key) as PathogenKey,
      family: String(r.model_type),
      datasetVersion: String(r.dataset_version),
      featureVersion: String(r.feature_version),
      trainedAt: String(r.training_date),
      validationMethod: r.validation_method == null ? null : String(r.validation_method),
      splitMethod: r.split_method == null ? null : String(r.split_method),
      randomSeed: toNum(r.random_seed),
      nTrain: toNum(r.n_train),
      nValidation: toNum(r.n_validation),
      nTest: toNum(r.n_test),
      heldOut: m
        ? {
            n: f(m, "n") ?? 0,
            nPositive: f(m, "n_positive") ?? 0,
            nNegative: f(m, "n_negative") ?? 0,
            prevalence: f(m, "positive_prevalence") ?? 0,
            threshold: f(m, "threshold") ?? 0.5,
            rocAuc: f(m, "roc_auc"),
            prAuc: f(m, "pr_auc"),
            prAucNormalized: f(m, "pr_auc_normalized"),
            brier: f(m, "brier_score"),
            balancedAccuracy: f(m, "balanced_accuracy"),
            sensitivity: f(m, "sensitivity"),
            specificity: f(m, "specificity"),
            precision: f(m, "precision"),
            f1: f(m, "f1"),
            mcc: f(m, "mcc"),
          }
        : null,
      crossValidation: cvInner
        ? {
            nSplits: f(cvInner, "n_splits") ?? 0,
            rocAuc: meanStd(cvInner.roc_auc),
            prAuc: meanStd(cvInner.pr_auc),
            f1: meanStd(cvInner.f1),
          }
        : null,
      calibration,
      expectedCalibrationError: expectedCalibrationError(calibration),
      libraryVersions: Object.fromEntries(
        Object.entries(libs).filter(([, v]) => typeof v === "string") as [string, string][],
      ),
      selectionReason: r.selection_reason == null ? null : String(r.selection_reason),
    } satisfies ModelRecord;
  });
}

/** How many medicines each active model scored, and how many were in its training data. */
export async function getModelCoverage(): Promise<
  { modelVersion: string; pathogenKey: PathogenKey; scored: number; inTraining: number }[]
> {
  const rows = await query<Record<string, unknown>>(`
    select p.model_version, p.pathogen_key, count(*) as scored,
           sum(case when dm.molecule_id is not null then 1 else 0 end) as in_training
      from predictions p
      join model_versions m on m.model_version = p.model_version and m.status = 'ACTIVE'
      left join dataset_members dm
        on dm.dataset_version = p.dataset_version
       and dm.molecule_id = p.molecule_id
       and dm.pathogen_key = p.pathogen_key
     group by p.model_version, p.pathogen_key
     order by p.pathogen_key
  `);
  return rows.map((r) => ({
    modelVersion: String(r.model_version),
    pathogenKey: String(r.pathogen_key) as PathogenKey,
    scored: toNum(r.scored) ?? 0,
    inTraining: toNum(r.in_training) ?? 0,
  }));
}
