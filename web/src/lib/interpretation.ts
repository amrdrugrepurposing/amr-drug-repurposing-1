/**
 * The prediction interpretation layer.
 *
 * Turns one stored model score, plus the verified records around it, into the
 * ten answers a reader needs to place it: what was evaluated, what the number
 * is, which model made it, whether the medicine was in training, whether it
 * has been independently validated, what supports it, what is missing, what
 * limits it, and what it cannot show.
 *
 * Rules this module is built to keep (each is pinned by `tests/interpretation.test.mjs`):
 *
 *  - Deterministic. Same input, same text. No network, no generative model.
 *  - Grounded. Every sentence is a template filled from a stored value. When a
 *    value is missing the text says it is unavailable; nothing is guessed.
 *  - No mechanism. It never explains WHY the model scored a molecule: the
 *    platform stores no per-prediction explanation, and it says so.
 *  - No efficacy. The score is a model score about laboratory-style activity
 *    data, never a probability of treatment working.
 *  - Training recall is not validation.
 *
 * Pure: relative imports only.
 */

import type { EvidenceClass } from "./evidence";
import { calibrationBinFor, familyLabel, type ModelRecord } from "./models";
import { DISCOVERY_THRESHOLD, DISCOVERY_THRESHOLD_TEXT, formatProbability } from "./science";
import type { PathogenKey } from "./types";

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

export interface InterpretationInput {
  pathogenKey: PathogenKey;
  /** Reader-facing organism name, e.g. "M. tuberculosis". */
  pathogenLabel: string;
  /** The stored model output in [0, 1]. */
  score: number;
  /** The model version that produced `score` (from the prediction row). */
  scoreModelVersion: string;
  /**
   * The model's recorded provenance and evaluation, already matched to
   * `scoreModelVersion` (see `modelForScore`). Null when unavailable.
   */
  model: ModelRecord | null;
  /** Null means membership could not be determined — not "absent". */
  inTrainingData: boolean | null;
  trainingSplit: string | null;
  /** Label the molecule carried in the training set, when it was in it. */
  trainingLabel: number | null;
  /** A stereoisomer of this medicine (same connectivity) was in training. */
  stereoisomerInTraining: boolean;
  /** Share of this pathogen's labelled records from resistant-strain assays; null = no labels. */
  resistantStrainFraction: number | null;
  /** Lab records this medicine has against this pathogen; null = could not be loaded. */
  labRecords: { records: number; actives: number } | null;
  /** Registered studies naming this medicine for any condition; null = not checked / could not load. */
  studiesMentioning: number | null;
  /** Registered studies whose conditions name this pathogen; null = not determined. */
  studiesForPathogen: number | null;
  /** Docking against this pathogen's target. */
  docking: { state: "scored" | "not-run" | "unavailable"; scoreKcalMol?: number } | null;
}

/* ------------------------------------------------------------------ */
/* Output                                                              */
/* ------------------------------------------------------------------ */

export type TrainingStatus = "recall" | "stereoisomer" | "unseen" | "unknown";

export interface Answer {
  /** The question, as it would be asked. */
  question: string;
  /** The deterministic answer. */
  answer: string;
  /** Which kind of statement the answer is. */
  kind: EvidenceClass;
}

export interface TechnicalRow {
  label: string;
  value: string;
}

export interface PredictionInterpretation {
  trainingStatus: TrainingStatus;
  /** Whether the score is at or above the website's discovery floor. */
  atOrAboveFloor: boolean;
  /** The score as shown: never "100%". */
  scoreText: string;
  /** The stored model metrics could be matched to the score's own version. */
  modelEvaluationAvailable: boolean;
  /** Level 1: plain language. */
  plain: string[];
  /** The ten answers. */
  answers: Answer[];
  /** Level 3: technical rows, all from stored values. */
  technical: TechnicalRow[];
  /** Always false today: the platform stores no per-prediction explanation. */
  explanationAvailable: boolean;
  explanationNote: string;
  /** What this result cannot establish. */
  cannotConclude: string[];
}

/** Stated once, because it is true of every prediction on the site. */
export const NO_EXPLANATION_NOTE =
  "The platform does not currently store a validated explanation for individual predictions, so it cannot say why the model gave this molecule this score. No feature importance, substructure highlight or mechanism is shown because none has been computed and validated for this prediction.";

export const CANNOT_CONCLUDE: readonly string[] = [
  "That the medicine treats, cures or prevents an infection.",
  "That it works against resistant strains: the models learned from species-level laboratory data.",
  "That it reaches or stays at a useful concentration in the body, or that it is safe for a new use.",
  "That it binds the protein it was docked against, or that this is how it would act.",
  "That FDA approval for an existing use extends to a new indication.",
  "That the score is a probability that a patient responds.",
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function trainingStatusOf(
  inTrainingData: boolean | null,
  stereoisomerInTraining: boolean,
): TrainingStatus {
  if (inTrainingData === true) return "recall";
  if (inTrainingData === null) return "unknown";
  return stereoisomerInTraining ? "stereoisomer" : "unseen";
}

const pct = (v: number | null, d = 0): string => (v === null ? "not recorded" : `${(v * 100).toFixed(d)}%`);
const num = (v: number | null, d = 3): string => (v === null ? "not recorded" : v.toFixed(d));
const n = (v: number | null): string => (v === null ? "not recorded" : v.toLocaleString("en-GB"));

function resistanceSentence(label: string, fraction: number | null): string {
  if (fraction === null) {
    return `No labelled laboratory records were found for ${label}, so how much of its training data came from resistant strains cannot be stated.`;
  }
  if (fraction === 0) {
    return `None of the laboratory records the ${label} model learned from names a resistant strain, so nothing about resistant ${label} is supported by this data.`;
  }
  return `Only ${pct(fraction, 1)} of the laboratory records the ${label} model learned from name a resistant strain. The model describes the species, not a resistant phenotype.`;
}

/* ------------------------------------------------------------------ */
/* The interpretation                                                  */
/* ------------------------------------------------------------------ */

export function interpretPrediction(input: InterpretationInput): PredictionInterpretation {
  const { pathogenLabel: label, model } = input;
  const status = trainingStatusOf(input.inTrainingData, input.stereoisomerInTraining);
  const scoreText = formatProbability(input.score, 1);
  const above = input.score >= DISCOVERY_THRESHOLD;
  const evaluated = model !== null;
  const memberLabel =
    input.trainingLabel === 1 ? "active" : input.trainingLabel === 0 ? "not active" : null;

  /* ---- Level 1: plain language ------------------------------------ */
  const plain: string[] = [];
  plain.push(
    `A computer model compared the shape of this molecule with thousands of compounds that laboratories had already tested against ${label}. The result, ${scoreText}, is how strongly the model's answer leaned towards “active”. It is a research signal that this medicine is worth testing, not a result about patients.`,
  );
  if (status === "recall") {
    plain.push(
      memberLabel
        ? `This medicine was already in the data the model learned from, recorded as ${memberLabel} against ${label}. So the score mostly shows the model recalling what it was taught. It is not a new finding and not an independent check.`
        : `This medicine was already in the data the model learned from. So the score mostly shows the model recalling what it was taught. It is not a new finding and not an independent check.`,
    );
  } else if (status === "stereoisomer") {
    plain.push(
      `This exact molecule was not in the training data, but a mirror-image form of it was. The model may be recognising a familiar pattern rather than detecting something new.`,
    );
  } else if (status === "unseen") {
    plain.push(
      `This medicine was not in the data the model learned from, so the score is a genuine prediction rather than recall. That still does not make it a validated result: it has not been checked by anyone else, and no laboratory test has been run by this project.`,
    );
  } else {
    plain.push(
      `The records do not show whether this medicine was in the model's training data, so the score cannot be called either recall or a new prediction.`,
    );
  }
  plain.push(
    above
      ? `The score is at or above ${DISCOVERY_THRESHOLD_TEXT}, the mark this website uses to decide which medicines to list for further investigation. That mark is a filter for finding leads, not a clinical cut-off.`
      : `The score is below ${DISCOVERY_THRESHOLD_TEXT}, the mark this website uses to decide which medicines to list for further investigation. A low score is not evidence that the medicine has no effect.`,
  );
  plain.push(
    `A high number is not proof that the medicine would treat an infection. Only laboratory experiments and, much later, clinical studies can show that.`,
  );

  /* ---- The ten answers ---------------------------------------------- */
  const answers: Answer[] = [];

  answers.push({
    question: "What was evaluated?",
    answer: `The chemical structure of this approved medicine, scored by a model for ${label}. The model estimates activity in laboratory-style assay data; it does not evaluate a patient, a dose or an infection.`,
    kind: "prediction",
  });
  answers.push({
    question: "What does the displayed number represent?",
    answer: model
      ? `A ${familyLabel(model.family).toLowerCase()} model score between 0 and 1 (the mean of its decision trees' predicted class probabilities, shown here as ${scoreText}). It is not a probability of activity, and it is not a probability that a patient responds. Its reliability is described in the technical details.`
      : `A model score between 0 and 1, shown as ${scoreText}. How this model's scores relate to observed outcomes is unavailable for this version, so it must not be read as a probability.`,
    kind: "prediction",
  });
  answers.push({
    question: "Which model generated it?",
    answer: model
      ? `${familyLabel(model.family)}, trained on ${model.featureVersion} molecular fingerprints for ${label}.`
      : `A model recorded as ${input.scoreModelVersion}. Its description could not be matched to this exact version.`,
    kind: "prediction",
  });
  answers.push({
    question: "What is the model version?",
    answer: model
      ? `${model.version}, trained ${model.trainedAt.slice(0, 10)} on dataset ${model.datasetVersion}.`
      : `${input.scoreModelVersion}. No stored evaluation for this exact version is available, so none is shown.`,
    kind: "prediction",
  });
  answers.push({
    question: "Was the medicine present in the training data?",
    answer:
      status === "recall"
        ? `Yes${memberLabel ? `, labelled ${memberLabel} for ${label}` : ""}${input.trainingSplit ? ` (${input.trainingSplit} split)` : ""}. The score is training-data recall, not an unseen prediction.`
        : status === "stereoisomer"
          ? `No, but a stereoisomer of it was. The score may reflect a familiar pattern.`
          : status === "unseen"
            ? `No. It was not in this model's training data for ${label}.`
            : `Unknown. The prediction carries no dataset reference, so membership could not be checked.`,
    kind: status === "unknown" ? "unavailable" : "prediction",
  });
  answers.push({
    question: "Is independent validation available?",
    answer: `No. The model was evaluated on a held-out part of the same published laboratory data it was trained on. No external, prospective or laboratory validation of this prediction has been performed.`,
    kind: "unavailable",
  });

  const support: string[] = [];
  if (input.labRecords && input.labRecords.records > 0) {
    support.push(
      `${n(input.labRecords.records)} recorded laboratory ${input.labRecords.records === 1 ? "measurement" : "measurements"} against ${label} (${n(input.labRecords.actives)} labelled active)`,
    );
  }
  if (input.docking?.state === "scored" && input.docking.scoreKcalMol !== undefined) {
    support.push(`a computed docking score of ${input.docking.scoreKcalMol.toFixed(1)} kcal/mol (a structural hypothesis)`);
  }
  if (input.studiesForPathogen && input.studiesForPathogen > 0) {
    support.push(
      `${n(input.studiesForPathogen)} registered ${input.studiesForPathogen === 1 ? "study whose" : "studies whose"} conditions name ${label} (registration, not a result)`,
    );
  }
  answers.push({
    question: "What supporting evidence exists?",
    answer:
      support.length > 0
        ? `Recorded for ${label}: ${support.join("; ")}.`
        : input.labRecords === null && input.studiesMentioning === null
          ? `Supporting records could not be loaded just now. That is not a finding.`
          : `None recorded for ${label} beyond the model score itself.`,
    kind: support.length > 0 ? "experimental" : "unavailable",
  });

  const missing: string[] = [];
  if (!input.labRecords || input.labRecords.records === 0) missing.push(`no laboratory measurement against ${label}`);
  if (!input.studiesForPathogen) missing.push(`no registered study for ${label} infection`);
  if (input.docking?.state !== "scored") missing.push("no completed docking score");
  missing.push("no independent validation", "no per-prediction explanation");
  answers.push({
    question: "What evidence is missing?",
    answer: `${missing[0].charAt(0).toUpperCase()}${missing[0].slice(1)}${missing.length > 1 ? `; ${missing.slice(1).join("; ")}` : ""}.`,
    kind: "unavailable",
  });

  answers.push({
    question: "What limitations affect interpretation?",
    answer: `${resistanceSentence(label, input.resistantStrainFraction)} The training labels come from published assays, which report active compounds more often than inactive ones.`,
    kind: "unavailable",
  });
  answers.push({
    question: "What conclusions cannot be made?",
    answer: CANNOT_CONCLUDE.slice(0, 3).join(" "),
    kind: "unavailable",
  });

  /* ---- Level 3: technical rows -------------------------------------- */
  const technical: TechnicalRow[] = [];
  technical.push({ label: "Model version", value: model ? model.version : `${input.scoreModelVersion} (record not matched)` });
  if (model) {
    technical.push({ label: "Model family", value: familyLabel(model.family) });
    technical.push({ label: "Feature representation", value: `${model.featureVersion}` });
    technical.push({ label: "Training dataset", value: model.datasetVersion });
    technical.push({
      label: "Validation method",
      value: [model.validationMethod, model.splitMethod ? `${model.splitMethod} split` : null, model.randomSeed !== null ? `seed ${model.randomSeed}` : null]
        .filter(Boolean)
        .join(" · ") || "not recorded",
    });
    technical.push({
      label: "Compounds (train / validation / test)",
      value: `${n(model.nTrain)} / ${n(model.nValidation)} / ${n(model.nTest)}`,
    });
    if (model.heldOut) {
      const h = model.heldOut;
      technical.push({
        label: "Held-out test, discrimination",
        value: `ROC-AUC ${num(h.rocAuc)} · PR-AUC ${num(h.prAuc)} (class share ${pct(h.prevalence, 1)}; normalised ${num(h.prAucNormalized)})`,
      });
      technical.push({
        label: `Held-out test, at the ${h.threshold} decision threshold`,
        value: `sensitivity ${pct(h.sensitivity, 1)} · specificity ${pct(h.specificity, 1)} · balanced accuracy ${pct(h.balancedAccuracy, 1)}`,
      });
      technical.push({ label: "Held-out test, Brier score", value: `${num(h.brier)} (lower is better; 0.25 is an uninformative 50/50 guess)` });
    } else {
      technical.push({ label: "Held-out test metrics", value: "not recorded" });
    }
    if (model.crossValidation?.rocAuc) {
      const cv = model.crossValidation;
      technical.push({
        label: `${cv.nSplits}-fold cross-validation (training portion)`,
        value: `ROC-AUC ${num(cv.rocAuc?.mean ?? null)} ± ${num(cv.rocAuc?.std ?? null)} · PR-AUC ${num(cv.prAuc?.mean ?? null)} ± ${num(cv.prAuc?.std ?? null)}`,
      });
    }
    if (model.expectedCalibrationError !== null) {
      technical.push({
        label: "Calibration (held-out test)",
        value: `expected calibration error ${num(model.expectedCalibrationError)}. This model is not probability-calibrated: scores and observed active rates differ.`,
      });
    } else {
      technical.push({ label: "Calibration", value: "no calibration evidence recorded" });
    }
    const bin = calibrationBinFor(input.score, model.calibration);
    if (bin && bin.count > 0 && bin.observedActive !== null) {
      technical.push({
        label: "Held-out compounds with a similar score",
        value: `${n(bin.count)} held-out literature compounds scored ${bin.lower.toFixed(1)}–${bin.upper.toFixed(1)}; ${pct(bin.observedActive, 0)} of them carried an “active” label. These are literature compounds, not approved medicines, so this is not the chance that this medicine is active.`,
      });
    }
    const libs = Object.entries(model.libraryVersions).map(([k, v]) => `${k} ${v}`);
    if (libs.length) technical.push({ label: "Libraries at training", value: libs.join(" · ") });
  }
  technical.push({
    label: "Training-data membership",
    value:
      status === "recall"
        ? `member${input.trainingSplit ? `, ${input.trainingSplit} split` : ""}${memberLabel ? `, labelled ${memberLabel}` : ""}`
        : status === "stereoisomer"
          ? "not a member; a stereoisomer is"
          : status === "unseen"
            ? "not a member"
            : "undetermined",
  });
  technical.push({
    label: "Resistant-strain share of training labels",
    value: input.resistantStrainFraction === null ? "no labels" : pct(input.resistantStrainFraction, 1),
  });
  technical.push({ label: "Prediction-specific explanation", value: "not available" });

  return {
    trainingStatus: status,
    atOrAboveFloor: above,
    scoreText,
    modelEvaluationAvailable: evaluated,
    plain,
    answers,
    technical,
    explanationAvailable: false,
    explanationNote: NO_EXPLANATION_NOTE,
    cannotConclude: [...CANNOT_CONCLUDE],
  };
}

/* ------------------------------------------------------------------ */
/* Level 2: medical background                                         */
/* ------------------------------------------------------------------ */

export interface MedicalInput {
  status: "antibacterial" | "other_anti_infective" | "not_anti_infective" | "unclassified" | null;
  indications: readonly string[];
  atcGroups: readonly string[];
  fdaClasses: readonly string[];
}

export interface MedicalReading {
  /** Existing antimicrobial, repurposing candidate, needs review, or not yet checked. */
  role: "existing-antimicrobial" | "repurposing-candidate" | "needs-review" | "not-checked";
  roleLabel: string;
  /** One sentence for the header. */
  summary: string;
}

/**
 * Whether the medicine is an existing antimicrobial or a repurposing
 * candidate, from the classification sources only (WHO ATC, FDA classes),
 * never from a name.
 */
export function readMedicalBackground(input: MedicalInput | null): MedicalReading {
  if (!input || !input.status) {
    return {
      role: "not-checked",
      roleLabel: "Classification not yet checked",
      summary: "The classification sources have not been searched for this medicine.",
    };
  }
  switch (input.status) {
    case "antibacterial":
      return {
        role: "existing-antimicrobial",
        roleLabel: "Existing antimicrobial",
        summary:
          "Classified as an existing antimicrobial by WHO ATC or FDA pharmacologic class, so it is not counted as a repurposing candidate.",
      };
    case "unclassified":
      return {
        role: "needs-review",
        roleLabel: "Classification needs review",
        summary:
          "Neither a WHO ATC code nor an FDA pharmacologic class says whether it is already an antimicrobial.",
      };
    case "other_anti_infective":
      return {
        role: "repurposing-candidate",
        roleLabel: "Other anti-infective, screened as a candidate",
        summary:
          "Approved as another kind of anti-infective (for example antifungal, antiviral or antiparasitic), and screened for antibacterial activity.",
      };
    default:
      return {
        role: "repurposing-candidate",
        roleLabel: "Approved medicine, screened as a candidate",
        summary:
          "Approved for a use outside infection and screened for antibacterial activity. Its approved use does not extend to treating infection.",
      };
  }
}

/* ------------------------------------------------------------------ */
/* Clinical studies                                                    */
/* ------------------------------------------------------------------ */

export interface StudyReading {
  /** Where the study is in its life, in words. Never a verdict. */
  statusText: string;
  /** What the status does not say. */
  caveat: string;
  group: "open" | "finished" | "stopped" | "unknown";
}

/**
 * What a registry status says and does not say. COMPLETED means recruitment and
 * follow-up ended; it is not a successful outcome.
 */
export function readStudyStatus(status: string | null): StudyReading {
  const s = (status ?? "").toUpperCase();
  if (s === "COMPLETED") {
    return {
      group: "finished",
      statusText: "Completed: the study has ended.",
      caveat: "Completed describes the study, not its result. The registry record here does not say whether the outcome was positive.",
    };
  }
  if (["RECRUITING", "NOT_YET_RECRUITING", "ENROLLING_BY_INVITATION", "ACTIVE_NOT_RECRUITING"].includes(s)) {
    return {
      group: "open",
      statusText: "Ongoing: the study has not finished.",
      caveat: "No outcome exists yet.",
    };
  }
  if (["TERMINATED", "WITHDRAWN", "SUSPENDED"].includes(s)) {
    return {
      group: "stopped",
      statusText: "Stopped before completion.",
      caveat: "A stopped study may have ended for many reasons; the stored record does not give them.",
    };
  }
  return {
    group: "unknown",
    statusText: "Status not recorded or not classified here.",
    caveat: "Nothing can be concluded from this status.",
  };
}

/** Whether a study's conditions name one of the four modelled bacteria. */
export type StudyRelevance = "names-modelled-pathogen" | "other-condition";
