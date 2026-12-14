# Explainability implementation report

Branch `feat/amr-intelligence-v2`. Nothing here is deployed.

## What was built

- `web/src/lib/interpretation.ts`: a pure, deterministic layer that turns one stored score plus the verified records around it into ten answers (what was evaluated, what the number is, which model, training membership, independent validation, support, what is missing, limits, what cannot be concluded). Same input gives the same text. No network call, no generative model.
- `web/src/lib/models.ts` and `queries/models.ts`: the model contract read from `model_versions`, with expected calibration error computed from stored bins. `modelForScore` returns null when the stored record is for a different version than the score's own, so a stale evaluation is never attached to a newer model.
- `web/src/lib/evidence.ts`: eight evidence classes (documented, experimental, prediction, structural, registered, validated, unavailable, future) and five feature statuses.
- `web/src/lib/evidenceSummary.ts`: separate evidence rows per medicine; failed loads, "not yet checked" and "none found" stay distinct; independent validation is always reported as none.
- `web/src/lib/future.ts`: the Future Vision content as typed data.
- Components in `web/src/components/evidence/` and `web/src/components/future/`.
- Study search by text and status group, and study rows that say what a registry status does not establish.

## What it refuses to do

No per-prediction explanation is shown, because none is stored. No mechanism is inferred from a score. A registered or completed study is never read as success. Training recall is labelled recall.

## Tests

`web/tests/interpretation.test.mjs` pins: recall versus unseen labelling, missing explanation text, model-version matching, study status interpretation, evidence summary states, and that only existing features are marked implemented, with no dates, figures or partner claims in the future content.

## Not done

A validated explanation method (none exists to adopt); uncertainty per prediction; calibration. See PRD-007 and PRD-008.
