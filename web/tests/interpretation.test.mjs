// Regression tests for the prediction interpretation layer, the model contract
// and the evidence vocabulary (src/lib/interpretation.ts, models.ts, evidence.ts).
//
//   node --test tests/interpretation.test.mjs
//
// What is pinned here: training recall is never called validation, a missing
// explanation is stated rather than invented, a score is only described with
// the metrics of its own model version, registry status is never read as an
// outcome, and a planned feature is never read as a delivered one.

import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("./") && !/\.[cm]?[jt]s$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});

const { interpretPrediction, readMedicalBackground, readStudyStatus, trainingStatusOf, CANNOT_CONCLUDE } =
  await import("../src/lib/interpretation.ts");
const { calibrationBinFor, expectedCalibrationError, modelForScore, shortVersion } = await import(
  "../src/lib/models.ts"
);
const { EVIDENCE, EVIDENCE_CLASSES, FEATURE_STATUS_LABEL, isDelivered } = await import("../src/lib/evidence.ts");

const BINS = [
  { lower: 0.0, upper: 0.5, meanScore: 0.25, observedActive: 0.4, count: 100 },
  { lower: 0.5, upper: 1.0, meanScore: 0.9, observedActive: 0.98, count: 300 },
];

function model(over = {}) {
  return {
    version: "RF-mrsa-v4",
    pathogenKey: "mrsa",
    family: "random_forest",
    datasetVersion: "DS-test",
    featureVersion: "morgan-r2-1024-v1",
    trainedAt: "2026-09-21T13:19:29+00:00",
    validationMethod: "scaffold split + 5-fold CV on train",
    splitMethod: "scaffold",
    randomSeed: 42,
    nTrain: 2953,
    nValidation: 693,
    nTest: 913,
    heldOut: {
      n: 913, nPositive: 730, nNegative: 183, prevalence: 0.8, threshold: 0.5,
      rocAuc: 0.959, prAuc: 0.99, prAucNormalized: 0.948, brier: 0.081,
      balancedAccuracy: 0.876, sensitivity: 0.878, specificity: 0.874, precision: 0.965, f1: 0.92, mcc: 0.676,
    },
    crossValidation: { nSplits: 5, rocAuc: { mean: 0.949, std: 0.004 }, prAuc: { mean: 0.982, std: 0.002 }, f1: null },
    calibration: BINS,
    expectedCalibrationError: expectedCalibrationError(BINS),
    libraryVersions: { "scikit-learn": "1.9.1" },
    selectionReason: null,
    ...over,
  };
}

function input(over = {}) {
  return {
    pathogenKey: "mrsa",
    pathogenLabel: "MRSA",
    score: 0.636,
    scoreModelVersion: "RF-mrsa-v4",
    model: model(),
    inTrainingData: false,
    trainingSplit: null,
    trainingLabel: null,
    stereoisomerInTraining: false,
    resistantStrainFraction: 0.129,
    labRecords: { records: 0, actives: 0 },
    studiesMentioning: 6,
    studiesForPathogen: 0,
    docking: { state: "not-run" },
    ...over,
  };
}

const allText = (r) =>
  [...r.plain, ...r.answers.map((a) => a.answer), ...r.technical.map((t) => t.value), r.explanationNote].join(" ");

describe("prediction interpretation", () => {
  test("answers all ten questions, in order", () => {
    const r = interpretPrediction(input());
    assert.equal(r.answers.length, 10);
    assert.deepEqual(
      r.answers.map((a) => a.question),
      [
        "What was evaluated?",
        "What does the displayed number represent?",
        "Which model generated it?",
        "What is the model version?",
        "Was the medicine present in the training data?",
        "Is independent validation available?",
        "What supporting evidence exists?",
        "What evidence is missing?",
        "What limitations affect interpretation?",
        "What conclusions cannot be made?",
      ],
    );
  });

  test("is deterministic", () => {
    assert.deepEqual(interpretPrediction(input()), interpretPrediction(input()));
  });

  test("training-data recall is labelled as recall and never as validation", () => {
    const r = interpretPrediction(input({ inTrainingData: true, trainingLabel: 1, trainingSplit: "train" }));
    assert.equal(r.trainingStatus, "recall");
    assert.match(r.plain.join(" "), /recalling what it was taught/);
    assert.match(r.plain.join(" "), /not a new finding and not an independent check/);
    const validation = r.answers.find((a) => a.question === "Is independent validation available?");
    assert.match(validation.answer, /^No\./);
    assert.equal(validation.kind, "unavailable");
  });

  test("an unseen medicine is still not called validated", () => {
    const r = interpretPrediction(input());
    assert.equal(r.trainingStatus, "unseen");
    assert.match(r.plain.join(" "), /not been checked by anyone else/);
    assert.doesNotMatch(allText(r), /independently validated/i);
  });

  test("a stereoisomer in training is flagged separately from recall", () => {
    const r = interpretPrediction(input({ stereoisomerInTraining: true }));
    assert.equal(r.trainingStatus, "stereoisomer");
    assert.match(r.plain.join(" "), /mirror-image form/);
  });

  test("unknown membership is unavailable, not 'unseen'", () => {
    const r = interpretPrediction(input({ inTrainingData: null }));
    assert.equal(r.trainingStatus, "unknown");
    const q = r.answers.find((a) => a.question === "Was the medicine present in the training data?");
    assert.match(q.answer, /^Unknown/);
    assert.equal(q.kind, "unavailable");
  });

  test("never claims an explanation exists", () => {
    const r = interpretPrediction(input());
    assert.equal(r.explanationAvailable, false);
    assert.match(r.explanationNote, /cannot say why/);
    assert.ok(r.technical.some((t) => t.label === "Prediction-specific explanation" && t.value === "not available"));
    assert.doesNotMatch(allText(r), /because it (binds|inhibits|targets)|mechanism of action|feature importance of/i);
  });

  test("never presents the score as a probability of response or efficacy", () => {
    const text = allText(interpretPrediction(input({ score: 0.97 })));
    assert.doesNotMatch(text, /chance of (curing|cure)|will treat|is effective|guaranteed|probability that (the )?patient responds(?!\.)/i);
    assert.match(text, /not a probability/);
    assert.match(text, /not proof that the medicine would treat an infection/);
  });

  test("a saturated score reads '>99%', never '100%'", () => {
    const r = interpretPrediction(input({ score: 1 }));
    assert.equal(r.scoreText, ">99%");
    assert.doesNotMatch(allText(r), /100%/);
  });

  test("threshold wording marks the website floor, not a clinical cutoff", () => {
    const high = interpretPrediction(input({ score: 0.81 }));
    const low = interpretPrediction(input({ score: 0.2 }));
    assert.equal(high.atOrAboveFloor, true);
    assert.equal(low.atOrAboveFloor, false);
    assert.match(high.plain.join(" "), /not a clinical cut-off/);
    assert.match(low.plain.join(" "), /not evidence that the medicine has no effect/);
  });

  test("missing model evaluation is stated, and no metrics are shown", () => {
    const r = interpretPrediction(input({ model: null }));
    assert.equal(r.modelEvaluationAvailable, false);
    const v = r.answers.find((a) => a.question === "What is the model version?");
    assert.match(v.answer, /No stored evaluation for this exact version is available/);
    assert.ok(!r.technical.some((t) => /ROC-AUC|Brier/.test(t.value)));
    assert.match(r.answers[1].answer, /must not be read as a probability/);
  });

  test("model-version consistency: another version's metrics are never attached", () => {
    const registry = [model({ version: "RF-mrsa-v4" })];
    assert.equal(modelForScore("RF-mrsa-v4", registry, "mrsa")?.version, "RF-mrsa-v4");
    assert.equal(modelForScore("RF-mrsa-v3", registry, "mrsa"), null);
    assert.equal(modelForScore("RF-mrsa-v4", registry, "ecoli"), null);
  });

  test("resistance wording distinguishes none, some and unknown", () => {
    const none = allText(interpretPrediction(input({ pathogenKey: "ecoli", pathogenLabel: "E. coli", resistantStrainFraction: 0 })));
    assert.match(none, /None of the laboratory records.*resistant strain/);
    const some = allText(interpretPrediction(input()));
    assert.match(some, /12\.9% of the laboratory records/);
    assert.match(some, /species, not a resistant phenotype/);
    const unknown = allText(interpretPrediction(input({ resistantStrainFraction: null })));
    assert.match(unknown, /cannot be stated/);
  });

  test("missing evidence is listed explicitly", () => {
    const r = interpretPrediction(input());
    const missing = r.answers.find((a) => a.question === "What evidence is missing?");
    assert.match(missing.answer, /no laboratory measurement against MRSA/i);
    assert.match(missing.answer, /no independent validation/);
    assert.match(missing.answer, /no per-prediction explanation/);
    const support = r.answers.find((a) => a.question === "What supporting evidence exists?");
    assert.equal(support.kind, "unavailable");
  });

  test("supporting evidence is quoted from the records and labelled as such", () => {
    const r = interpretPrediction(
      input({ labRecords: { records: 12, actives: 9 }, studiesForPathogen: 2, docking: { state: "scored", scoreKcalMol: -8.3 } }),
    );
    const support = r.answers.find((a) => a.question === "What supporting evidence exists?");
    assert.match(support.answer, /12 recorded laboratory measurements/);
    assert.match(support.answer, /9 labelled active/);
    assert.match(support.answer, /-8\.3 kcal\/mol \(a structural hypothesis\)/);
    assert.match(support.answer, /registration, not a result/);
  });

  test("failed loads are not reported as 'no evidence'", () => {
    const r = interpretPrediction(input({ labRecords: null, studiesMentioning: null, studiesForPathogen: null }));
    const support = r.answers.find((a) => a.question === "What supporting evidence exists?");
    assert.match(support.answer, /could not be loaded just now\. That is not a finding/);
  });

  test("calibration is described as imperfect, and the bin is not read as this medicine's chance", () => {
    const r = interpretPrediction(input({ score: 0.7 }));
    const cal = r.technical.find((t) => t.label === "Calibration (held-out test)");
    assert.match(cal.value, /not probability-calibrated/);
    const bin = r.technical.find((t) => t.label === "Held-out compounds with a similar score");
    assert.match(bin.value, /98% of them carried an “active” label/);
    assert.match(bin.value, /not the chance that this medicine is active/);
  });

  test("cannot-conclude list covers the mandatory non-claims", () => {
    const joined = CANNOT_CONCLUDE.join(" ");
    for (const phrase of [/treats, cures or prevents/, /resistant strains/, /binds the protein/, /new indication/, /patient responds/]) {
      assert.match(joined, phrase);
    }
  });
});

describe("model contract", () => {
  test("calibration bin lookup includes the upper edge of the last bin", () => {
    assert.equal(calibrationBinFor(1, BINS)?.upper, 1.0);
    assert.equal(calibrationBinFor(0.5, BINS)?.lower, 0.5);
    assert.equal(calibrationBinFor(0.1, BINS)?.lower, 0.0);
    assert.equal(calibrationBinFor(0.5, null), null);
    assert.equal(calibrationBinFor(Number.NaN, BINS), null);
  });

  test("expected calibration error is the count-weighted mean gap", () => {
    // (100*|0.25-0.4| + 300*|0.9-0.98|) / 400 = (15 + 24) / 400
    assert.ok(Math.abs(expectedCalibrationError(BINS) - 0.0975) < 1e-9);
    assert.equal(expectedCalibrationError(null), null);
    assert.equal(expectedCalibrationError([{ lower: 0, upper: 1, meanScore: 0.5, observedActive: null, count: 0 }]), null);
  });

  test("short version", () => {
    assert.equal(shortVersion("RF-kpneumoniae-v5"), "v5");
    assert.equal(shortVersion("custom"), "custom");
  });
});

describe("existing antimicrobial vs repurposing candidate", () => {
  test("classification comes from the status, and unknown stays unknown", () => {
    assert.equal(readMedicalBackground({ status: "antibacterial", indications: [], atcGroups: [], fdaClasses: [] }).role, "existing-antimicrobial");
    assert.equal(readMedicalBackground({ status: "not_anti_infective", indications: [], atcGroups: [], fdaClasses: [] }).role, "repurposing-candidate");
    assert.equal(readMedicalBackground({ status: "other_anti_infective", indications: [], atcGroups: [], fdaClasses: [] }).role, "repurposing-candidate");
    assert.equal(readMedicalBackground({ status: "unclassified", indications: [], atcGroups: [], fdaClasses: [] }).role, "needs-review");
    assert.equal(readMedicalBackground(null).role, "not-checked");
    assert.equal(readMedicalBackground({ status: null, indications: [], atcGroups: [], fdaClasses: [] }).role, "not-checked");
  });

  test("a candidate's approved use is never extended to infection", () => {
    const r = readMedicalBackground({ status: "not_anti_infective", indications: ["cushing's syndrome"], atcGroups: [], fdaClasses: [] });
    assert.match(r.summary, /does not extend to treating infection/);
  });
});

describe("clinical study interpretation", () => {
  test("completed is not a successful outcome", () => {
    const r = readStudyStatus("COMPLETED");
    assert.equal(r.group, "finished");
    assert.match(r.caveat, /not its result/);
    assert.doesNotMatch(r.statusText + r.caveat, /success|positive result achieved|effective/i);
  });

  test("ongoing, stopped and unknown statuses are distinguished", () => {
    assert.equal(readStudyStatus("RECRUITING").group, "open");
    assert.equal(readStudyStatus("ACTIVE_NOT_RECRUITING").group, "open");
    assert.equal(readStudyStatus("TERMINATED").group, "stopped");
    assert.equal(readStudyStatus("WITHDRAWN").group, "stopped");
    assert.equal(readStudyStatus(null).group, "unknown");
    assert.equal(readStudyStatus("SOMETHING_NEW").group, "unknown");
  });
});

describe("evidence classes and feature status", () => {
  test("exactly the eight required classes, each with a label, a shape and a meaning", () => {
    assert.deepEqual([...EVIDENCE_CLASSES].sort(), [
      "documented", "experimental", "future", "prediction", "registered", "structural", "unavailable", "validated",
    ]);
    assert.equal(EVIDENCE_CLASSES.length, 8);
    const shapes = new Set();
    for (const key of EVIDENCE_CLASSES) {
      const c = EVIDENCE[key];
      assert.ok(c.label && c.meaning && c.shape, key);
      shapes.add(c.shape);
    }
    // Shape, not colour, is the carrier: every class has its own.
    assert.equal(shapes.size, 8);
  });

  test("computational classes are dashed so they read as 'not measured'", () => {
    assert.equal(EVIDENCE.prediction.dashed, true);
    assert.equal(EVIDENCE.structural.dashed, true);
    assert.equal(EVIDENCE.experimental.dashed, false);
  });

  test("no class claims independent validation by default", () => {
    assert.match(EVIDENCE.validated.meaning, /No result on this site currently carries this mark/);
  });

  test("only 'implemented' describes something that exists", () => {
    assert.equal(isDelivered("implemented"), true);
    for (const s of ["in-development", "planned", "research-concept", "requires-validation"]) {
      assert.equal(isDelivered(s), false, s);
    }
    assert.equal(FEATURE_STATUS_LABEL["research-concept"], "Research concept");
  });

  test("trainingStatusOf covers the four cases", () => {
    assert.equal(trainingStatusOf(true, false), "recall");
    assert.equal(trainingStatusOf(true, true), "recall");
    assert.equal(trainingStatusOf(false, true), "stereoisomer");
    assert.equal(trainingStatusOf(false, false), "unseen");
    assert.equal(trainingStatusOf(null, true), "unknown");
  });
});

describe("buildEvidenceSummary", async () => {
  const { buildEvidenceSummary } = await import("../src/lib/evidenceSummary.ts");
  const base = {
    predictionCount: 4, predictionsInTraining: 1, studiesChecked: true, studyTotal: 3,
    labRecords: 12, dockingScored: 2, dockingTargets: 4, classified: true,
  };
  const row = (rows, kind) => rows.find((r) => r.kind === kind);

  test("never reduces to one number: one row per evidence kind", () => {
    const rows = buildEvidenceSummary(base);
    assert.equal(new Set(rows.map((r) => r.kind)).size, rows.length);
  });
  test("a failed load is not read as zero", () => {
    const rows = buildEvidenceSummary({ ...base, labRecords: null, studyTotal: null, dockingScored: null });
    assert.equal(row(rows, "experimental").state, "could-not-load");
    assert.equal(row(rows, "registered").state, "could-not-load");
    assert.equal(row(rows, "structural").state, "could-not-load");
  });
  test("not checked, none found and present stay apart", () => {
    assert.equal(row(buildEvidenceSummary({ ...base, studiesChecked: false }), "registered").state, "not-checked");
    assert.equal(row(buildEvidenceSummary({ ...base, studyTotal: 0 }), "registered").state, "none-found");
    assert.equal(row(buildEvidenceSummary(base), "registered").state, "present");
  });
  test("a registered study is described as registration, not a result", () => {
    assert.match(row(buildEvidenceSummary(base), "registered").text, /not a result/);
  });
  test("training recall is named, and independent validation is always absent", () => {
    const rows = buildEvidenceSummary(base);
    assert.match(row(rows, "prediction").text, /recall/);
    assert.equal(row(rows, "validated").state, "none-found");
  });
});

describe("future vision data", async () => {
  const f = await import("../src/lib/future.ts");
  const items = [...f.ALL_ITEMS, ...f.ROADMAP];

  test("only what exists in this build is implemented", () => {
    const built = items.filter((i) => i.status === "implemented").map((i) => i.title).sort();
    assert.deepEqual(built, ["AMR Web", "Research prototype"]);
  });
  test("every item has a known status", () => {
    for (const i of items) assert.ok(i.status in FEATURE_STATUS_LABEL, i.title);
  });
  test("no delivery dates, performance figures or partner claims", () => {
    for (const i of items) {
      const text = `${i.title} ${i.body ?? i.summary}`;
      assert.doesNotMatch(text, /\b(19|20)\d\d\b|\bQ[1-4]\b/, `date in: ${i.title}`);
      assert.doesNotMatch(text, /\d+\s?(x|×|%)\s|faster than|\bpatent(ed|able)?\b.*\b(granted|owned)/i, `claim in: ${i.title}`);
      assert.doesNotMatch(text, /\b(partnered|partnership with|in partnership)\b/i, `partner in: ${i.title}`);
    }
  });
  test("roadmap runs prototype to validated research, in order", () => {
    assert.equal(f.ROADMAP[0].id, "prototype");
    assert.equal(f.ROADMAP.at(-1).id, "validated");
  });
});
