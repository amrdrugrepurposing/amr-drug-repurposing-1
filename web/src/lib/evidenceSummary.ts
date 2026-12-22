/**
 * Section F. What is known and unknown about one medicine, as separate rows
 * rather than one combined score. Each row names its evidence class, says
 * what exists in words, and keeps "not yet checked", "none found" and "could
 * not load" apart.
 *
 * Pure: relative imports only. Pinned by `tests/interpretation.test.mjs`.
 */

import type { EvidenceClass } from "./evidence";

/** `null` means the value could not be loaded; it is never read as zero. */
export interface SummaryInput {
  predictionCount: number | null;
  /** Of those predictions, how many were in the model's training data. */
  predictionsInTraining: number | null;
  /** null = the registry has not been searched for this medicine. */
  studiesChecked: boolean | null;
  studyTotal: number | null;
  labRecords: number | null;
  dockingScored: number | null;
  dockingTargets: number | null;
  classified: boolean | null;
}

export type SummaryState = "present" | "none-found" | "not-checked" | "could-not-load";

export interface SummaryRow {
  kind: EvidenceClass;
  title: string;
  state: SummaryState;
  text: string;
  /** In-page anchor of the section that holds the detail; null when this row is all the page says. */
  anchor: string | null;
}

const n = (v: number) => v.toLocaleString("en-GB");

export function buildEvidenceSummary(i: SummaryInput): SummaryRow[] {
  const rows: SummaryRow[] = [];

  rows.push(
    i.classified === null
      ? { kind: "documented", title: "Approved use", state: "could-not-load", text: "Could not load the classification records.", anchor: "background" }
      : i.classified
        ? { kind: "documented", title: "Approved use", state: "present", text: "An approved use or classification is recorded from FDA, WHO or ChEMBL.", anchor: "background" }
        : { kind: "documented", title: "Approved use", state: "not-checked", text: "The classification sources have not been searched for this medicine.", anchor: "background" },
  );

  rows.push(
    i.predictionCount === null
      ? { kind: "prediction", title: "Model scores", state: "could-not-load", text: "Could not load the model scores.", anchor: "predictions" }
      : i.predictionCount === 0
        ? { kind: "prediction", title: "Model scores", state: "none-found", text: "No active model scored this medicine.", anchor: "predictions" }
        : {
            kind: "prediction",
            title: "Model scores",
            state: "present",
            text:
              `${n(i.predictionCount)} of 4 organisms scored.` +
              (i.predictionsInTraining === null
                ? " Training membership could not be checked."
                : i.predictionsInTraining > 0
                  ? ` ${n(i.predictionsInTraining)} of them are recall: the medicine was in the training data.`
                  : " None was in a model's training data. None is independently validated."),
            anchor: "predictions",
          },
  );

  rows.push(
    i.labRecords === null
      ? { kind: "experimental", title: "Laboratory records", state: "could-not-load", text: "Could not load the laboratory records.", anchor: null }
      : i.labRecords === 0
        ? { kind: "experimental", title: "Laboratory records", state: "none-found", text: "No laboratory measurement against the four organisms in the ChEMBL records loaded here.", anchor: null }
        : { kind: "experimental", title: "Laboratory records", state: "present", text: `${n(i.labRecords)} recorded ${i.labRecords === 1 ? "measurement" : "measurements"}. Assay results, not patient outcomes.`, anchor: null },
  );

  rows.push(
    i.dockingScored === null || i.dockingTargets === null
      ? { kind: "structural", title: "Docking", state: "could-not-load", text: "Could not load docking results.", anchor: "structural" }
      : i.dockingScored === 0
        ? { kind: "structural", title: "Docking", state: "not-checked", text: "No completed docking score yet.", anchor: "structural" }
        : { kind: "structural", title: "Docking", state: "present", text: `${n(i.dockingScored)} of ${n(i.dockingTargets)} targets have a score. A computed estimate, not a measured binding.`, anchor: "structural" },
  );

  rows.push(
    i.studiesChecked === null
      ? { kind: "registered", title: "Registered studies", state: "could-not-load", text: "Could not load the registry records.", anchor: "clinical" }
      : !i.studiesChecked
        ? { kind: "registered", title: "Registered studies", state: "not-checked", text: "The trial registry has not been searched for this medicine.", anchor: "clinical" }
        : i.studyTotal === null
          ? { kind: "registered", title: "Registered studies", state: "could-not-load", text: "Could not load the study count.", anchor: "clinical" }
          : i.studyTotal === 0
            ? { kind: "registered", title: "Registered studies", state: "none-found", text: "The registry was searched and no registered study names this medicine.", anchor: "clinical" }
            : { kind: "registered", title: "Registered studies", state: "present", text: `${n(i.studyTotal)} registered ${i.studyTotal === 1 ? "study names" : "studies name"} it. Registration is not a result: published outcomes are not captured here.`, anchor: "clinical" },
  );

  rows.push({
    kind: "validated",
    title: "Independent validation",
    state: "none-found",
    text: "None. Model validation is internal, on a held-out split of the same literature data.",
    anchor: "understanding",
  });

  return rows;
}
