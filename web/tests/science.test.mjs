// Unit tests for the scientific display rules in src/lib/science.ts.
//
// Ported from the retired Streamlit prototype's tests/test_dashboard.py
// (TestPercentageSemantics, TestProbabilityNeverImpliesCertainty,
// TestMedicineDiseaseExplorer) when the prototype was removed, so the rules in
// CLAUDE.md stay pinned by a test. Runs on Node's built-in type stripping; the
// resolve hook only adds the ".ts" extension the source omits.
//
//   node --test tests/science.test.mjs

import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("./") && !/\.[cm]?[jt]s$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
});

const science = await import("../src/lib/science.ts");
const {
  assertHonestLabel,
  MisleadingLabelError,
  formatProbability,
  matchModelledPathogen,
  mayShowProbability,
  ACTIVITY_LABEL,
  NO_MODEL_NOTICE,
  DOCKING_SCREENING_TARGET_KCAL_MOL,
} = science;

test("labels implying clinical benefit are refused", () => {
  for (const label of [
    "effectiveness", "91% effectiveness", "clinical success", "chance of curing MRSA",
    "treatment efficacy", "guaranteed response", "will treat MRSA",
  ]) {
    assert.throws(() => assertHonestLabel(label), MisleadingLabelError, label);
  }
});

test("the permitted activity label passes", () => {
  assert.doesNotThrow(() => assertHonestLabel(ACTIVITY_LABEL));
  assert.doesNotThrow(() => assertHonestLabel("AI-predicted activity against MRSA"));
});

test("a probability never implies certainty", () => {
  assert.equal(formatProbability(1.0), ">99%");
  assert.equal(formatProbability(0.999), ">99%");
  assert.ok(!formatProbability(1.0).includes("100%"));
  assert.equal(formatProbability(1.4), ">99%", "out of range is clamped");
  assert.equal(formatProbability(0.002), "<1%");
});

test("ordinary values are shown plainly and a real zero survives", () => {
  assert.equal(formatProbability(0.91), "91%");
  assert.equal(formatProbability(0.5), "50%");
  assert.equal(formatProbability(0.0), "0%");
  assert.equal(formatProbability(-0.2), "0%");
});

test("a missing probability is a dash, never a number", () => {
  assert.equal(formatProbability(null), "—");
  assert.equal(formatProbability(Number.NaN), "—");
});

test("modelled conditions map onto a pathogen", () => {
  const cases = {
    "Methicillin Resistant Staphylococcus Aureus": "mrsa",
    "Klebsiella pneumoniae bacteraemia": "kpneumoniae",
    "Latent TB Infection": "mtb",
    "Escherichia coli urinary infection": "ecoli",
    "E. coli bacteraemia": "ecoli",
    "E coli infection": "ecoli",
    "E.coli sepsis": "ecoli",
  };
  for (const [disease, key] of Object.entries(cases)) {
    assert.equal(matchModelledPathogen(disease), key, disease);
  }
});

test("colitis is not E. coli", () => {
  for (const disease of [
    "Ulcerative Colitis", "Clostridium difficile colitis",
    "Inflammatory Bowel Disease; Ulcerative Colitis",
  ]) {
    assert.equal(matchModelledPathogen(disease), null, disease);
  }
});

test("conditions outside the four models have no pathogen", () => {
  for (const disease of [
    "Migraine", "Glaucoma", "Type 2 Diabetes", "Breast Cancer",
    "Helicobacter Pylori Infection", "", null, undefined,
  ]) {
    assert.equal(matchModelledPathogen(disease), null, String(disease));
  }
});

test("a probability may be shown only for a modelled pathogen with a real value", () => {
  assert.equal(mayShowProbability("mrsa", 0.8), true);
  assert.equal(mayShowProbability("mrsa", null), false);
  assert.equal(mayShowProbability("mrsa", Number.NaN), false);
  assert.equal(mayShowProbability("cancer", 0.8), false);
  assert.equal(mayShowProbability(null, 0.8), false);
});

test("the no-model notice states the limitation", () => {
  assert.match(NO_MODEL_NOTICE, /no percentage is shown/i);
  for (const name of ["MRSA", "E. coli", "K. pneumoniae", "M. tuberculosis"]) {
    assert.ok(NO_MODEL_NOTICE.includes(name), name);
  }
});

test("the docking screening target is the project's -7.0 kcal/mol", () => {
  assert.equal(DOCKING_SCREENING_TARGET_KCAL_MOL, -7.0);
});
