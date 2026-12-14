/**
 * The eight kinds of statement this product makes, and nothing else.
 *
 * Every claim on a medicine page belongs to exactly one of these. They are kept
 * apart on purpose: a computational score, a laboratory record, a registered
 * study and an approved use are different things, and the interface must never
 * let one read as another. The marks are shapes as well as colours (see
 * `components/evidence/EvidenceMark.tsx`), so the difference survives
 * greyscale and colour-blindness.
 *
 * Pure and dependency-free: safe on the server, in the browser and in tests.
 */

export const EVIDENCE_CLASSES = [
  "documented",
  "experimental",
  "prediction",
  "structural",
  "registered",
  "validated",
  "unavailable",
  "future",
] as const;

export type EvidenceClass = (typeof EVIDENCE_CLASSES)[number];

export interface EvidenceClassInfo {
  key: EvidenceClass;
  /** The name shown beside the mark. */
  label: string;
  /** One sentence that says what the class is and what it is not. */
  meaning: string;
  /** Shape drawn for the class; the colour is secondary. */
  shape: "diamond" | "square" | "triangle" | "hexagon" | "diamond-dot" | "check-circle" | "ring" | "dotted";
  /** CSS colour token. */
  color: string;
  /** Computational classes use a dashed frame so they read as "not measured". */
  dashed: boolean;
}

export const EVIDENCE: Record<EvidenceClass, EvidenceClassInfo> = {
  documented: {
    key: "documented",
    label: "Documented medical information",
    meaning:
      "Established knowledge recorded by an authority (FDA, WHO, DailyMed, ChEMBL) about an approved use. It describes what a medicine is approved for today, not what it might do.",
    shape: "diamond",
    color: "var(--color-clinical)",
    dashed: false,
  },
  experimental: {
    key: "experimental",
    label: "Recorded experimental evidence",
    meaning:
      "A laboratory measurement published in the literature and stored in ChEMBL. It is a measurement in an assay, not an outcome in a patient.",
    shape: "square",
    color: "var(--color-experimental)",
    dashed: false,
  },
  prediction: {
    key: "prediction",
    label: "Computational prediction",
    meaning:
      "A score from a machine-learning model. Nothing was measured: it estimates, from chemical structure, how much a molecule resembles compounds that were active in past assays.",
    shape: "triangle",
    color: "var(--color-computational)",
    dashed: true,
  },
  structural: {
    key: "structural",
    label: "Computational structural evidence",
    meaning:
      "A docking score: a computer estimate of how a molecule might sit in one protein pocket. It is a structural hypothesis, not a binding measurement.",
    shape: "hexagon",
    color: "var(--color-computational)",
    dashed: true,
  },
  registered: {
    key: "registered",
    label: "Registered clinical study",
    meaning:
      "A study someone registered on ClinicalTrials.gov. A registration describes a study; it does not say the study worked.",
    shape: "diamond-dot",
    color: "var(--color-clinical)",
    dashed: false,
  },
  validated: {
    key: "validated",
    label: "Independently validated evidence",
    meaning:
      "A result reproduced by a party other than the one that produced it. No result on this site currently carries this mark.",
    shape: "check-circle",
    color: "var(--color-clinical)",
    dashed: false,
  },
  unavailable: {
    key: "unavailable",
    label: "Unavailable evidence",
    meaning:
      "Searched and not found, not yet checked, or not captured in this dataset. It is never the same as “no effect”.",
    shape: "ring",
    color: "var(--color-none)",
    dashed: false,
  },
  future: {
    key: "future",
    label: "Future research",
    meaning: "Something planned or proposed. It does not exist yet and nothing on this site depends on it.",
    shape: "dotted",
    color: "var(--color-unchecked)",
    dashed: true,
  },
};

/**
 * How a roadmap or capability item is described. The words are fixed so a
 * planned feature can never be written up as a delivered one.
 */
export const FEATURE_STATUSES = [
  "implemented",
  "in-development",
  "planned",
  "research-concept",
  "requires-validation",
] as const;

export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export const FEATURE_STATUS_LABEL: Record<FeatureStatus, string> = {
  implemented: "Implemented",
  "in-development": "In development",
  planned: "Planned",
  "research-concept": "Research concept",
  "requires-validation": "Requires validation",
};

/** Only `implemented` describes something that exists in this build. */
export function isDelivered(status: FeatureStatus): boolean {
  return status === "implemented";
}
