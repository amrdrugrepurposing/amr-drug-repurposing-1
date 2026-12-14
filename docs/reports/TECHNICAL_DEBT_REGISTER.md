# Technical debt register

Open items as of 2026-12-14. Severity: High / Medium / Low. Complexity: S / M / L.
Owner approval is needed for anything touching production.

| ID | Item | Severity | Cmplx | Depends on | Priority |
| --- | --- | --- | --- | --- | --- |
| TD-01 | Database password exposure at handover; rotation unverified | High | S | owner approval | 1 |
| TD-02 | Website DB connection has no TLS setting (`sslmode`, postgres.js `ssl`) | High | S | TD-01 window, preview test | 1 |
| TD-03 | No read-only DB role; the status CLI and checks run with full privileges | High | S | | 2 |
| TD-04 | `web/package-lock.json` out of sync: `npm ci` fails (`@emnapi/*` missing) | Medium | S | | 2 |
| TD-05 | No CI: no automated type check, lint, test or build | Medium | M | TD-04 | 2 |
| TD-06 | No scheduled backups; the only dump is `AMR_Supabase_Export_2026-10-27.zip` | High | M | | 2 |
| TD-07 | Single environment (production); no staging | Medium | M | | 3 |
| TD-08 | Credentials in plaintext files beside the repo | Medium | S | | 3 |
| TD-09 | `DOCKING_OPERATOR_TOKEN` unset; operator actions unusable | Low | S | | 4 |
| TD-10 | No monitoring, alerting or log collection | Medium | M | PRD-004 | 3 |
| TD-11 | Batch docking paused: 3,478 queued, 0 workers; no hosted worker | Medium | M | PRD-001 | 3 |
| TD-12 | Job 4976 is `DOCKING_FAILED` (false failure fixed in `f604d45`); not requeued | Low | S | owner approval | 4 |
| TD-13 | `HEALTHCHECK` in the worker image runs a full `--check` (loads four models) every 60 s | Low | S | | 4 |
| TD-14 | Resistance-phenotype coverage 7.2% overall, 0% for *E. coli* | Medium | L | scientific review | separate |
| TD-15 | Update worker does not classify new medicines; `classify` is a manual step | Medium | M | | 3 |
| TD-16 | `docs/history/` holds long historical specs that duplicate some current docs | Low | S | | 5 |
| TD-17 | `docs/` has no index page; `web/README.md` is minimal | Low | S | | 5 |
| TD-18 | Hard-coded labels `local/kaggle/colab` in `web/src/components/docking/LiveProgress.tsx` and a comment in `web/src/lib/queries/docking.ts` and migration `0005` | Low | S | UI change review | 5 |
| TD-19 | No `loading.tsx`; custom not-found page absent | Low | S | PRD-005 | 5 |
| TD-20 | Python and web code have no dead-code tooling (vulture, knip) | Low | S | | 5 |

## Resolved in this consolidation
- Streamlit dashboard, Kaggle, Colab, GCP worker script, Uni-Dock benchmark image
  and the dashboard Dockerfile removed.
- Scientific display rules now pinned by `web/tests/science.test.mjs`.
- `tests/test_update_worker.py::test_another_model_renamed_into_place_is_refused`
  no longer depends on a superseded model that the handover package omits.
- `gemmi` added to `pyproject.toml` (required by `meeko` at import time).
- Docker files moved under `docker/`.

## Notes
- TD-18 is left unchanged on purpose: the labels are harmless display keys for
  historical worker rows and changing UI strings is out of scope here.
- Never fix TD-01 or TD-02 without a preview deployment and a rollback plan.
