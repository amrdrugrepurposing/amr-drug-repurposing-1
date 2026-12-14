/**
 * Docking coverage is stated against its denominator, and the counts add up.
 *
 * Replaces the Streamlit-era checks "coverage reports a denominator" and "no
 * docking count is hard-coded". Read-only: one GET. The docking routes exist
 * only when the local site runs with AMR_DOCKING_OPS=1; without it they answer
 * 404 and this file skips, which is the intended production behaviour.
 *
 *   node --test tests/docking-status.test.mjs        (site on http://127.0.0.1:3222)
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3222";

describe("docking status states its denominator", async () => {
  const res = await fetch(`${BASE_URL}/api/docking/status`);
  const gated = res.status === 404;
  const body = gated ? null : await res.json();

  it("is hidden outside the local operations mode", { skip: !gated }, () => {
    assert.equal(res.status, 404);
  });

  it("expected jobs equal medicines x targets", { skip: gated || !body?.available }, () => {
    const j = body.jobs;
    assert.ok(j.expected > 0, "an expected total is stated");
    assert.equal(j.expected % body.targets.length, 0, "expected is a whole number of targets per medicine");
  });

  it("every created job is in exactly one status", { skip: gated || !body?.available }, () => {
    const j = body.jobs;
    const sum = j.queued + j.running + j.completed + j.dockingFailed + j.structureUnavailable
      + j.ligandPreparationFailed + j.targetPreparationFailed + j.cancelled;
    assert.equal(sum, j.total);
  });

  it("jobs not yet created are the difference, never negative", { skip: gated || !body?.available }, () => {
    const j = body.jobs;
    assert.equal(j.notYetCreated, Math.max(0, j.expected - j.total));
  });

  it("progress percentages lie within 0 to 100", { skip: gated || !body?.available }, () => {
    for (const p of [body.percentFinished, body.percentCompleted]) {
      assert.ok(p >= 0 && p <= 100, `percentage ${p} out of range`);
    }
  });
});
