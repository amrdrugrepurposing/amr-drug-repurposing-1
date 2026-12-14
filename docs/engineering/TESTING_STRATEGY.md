# Testing strategy

Three suites. None of them touches production data or the network.

| Suite | Command | What it covers |
| --- | --- | --- |
| Python | `.\.venv\Scripts\python.exe -m pytest tests/ -o addopts="" -q` | Chemistry, ML, ingestion, ranking, classification, labelling, docking, batch docking queue, update worker, research-database integrity. |
| Website science rules | `cd web && npm run test:science` | The scientific display rules in `src/lib/science.ts`. |
| Website data integrity | `cd web && npm run test:data` | The live site's pages and API against the real database. Needs a running instance (`BASE_URL`). |

Plus `npx tsc --noEmit`, `npm run lint` and `npm run build` for the website.

## Why these are safe to run

- `tests/conftest.py` gives every test a **fresh SQLite database in a temp
  directory**. External services are replaced with deterministic fakes.
- `tests/test_library_integrity.py` opens `data/amr.sqlite` **read-only**
  (`file:...?mode=ro`) and skips entirely when the file is absent.
- `tests/test_batchdock.py` needs `AMR_TEST_DATABASE_URL`, a **disposable**
  Postgres (`docker compose --profile test run --rm docking-test` brings up a
  throwaway `postgres:16-alpine` on a tmpfs). Without it those tests skip.
  Never point that variable at production.
- `tests/test_update_worker.py` sets fake connection strings
  (`postgresql://example/db`) and never opens a real connection.
- The data-integrity suite issues **read-only HTTP GETs**. It does not exercise
  the queue-changing operator endpoints.

Confirm before running anything new: read the fixtures first. A test that
writes to Supabase is a bug, not a test.

## Scientific integrity is pinned by tests

The rules in `CLAUDE.md` are not style guidance — each is enforced in code and
covered by a test:

| Rule | Where it is pinned |
| --- | --- |
| Only the four modelled bacteria may show a probability | `web/tests/science.test.mjs` (`matchModelledPathogen`, `mayShowProbability`) |
| A percentage always carries its meaning; labels implying clinical benefit are refused | `web/tests/science.test.mjs` (`assertHonestLabel`) |
| A probability never reads as certainty (`>99%`, not `100%`) | `web/tests/science.test.mjs` (`formatProbability`) |
| A missing value is a dash, never a zero | `web/tests/science.test.mjs` |
| The −7.0 kcal/mol screening target is this project's, not a universal cutoff | `web/tests/science.test.mjs`, `web/tests/data-integrity.test.mjs` |
| "No evidence found" ≠ "not yet checked" ≠ "no effect" | `web/tests/data-integrity.test.mjs`, `tests/test_classification.py` |
| Library and dataset stay distinct populations; one current prediction per medicine per pathogen | `tests/test_library_integrity.py` |

`web/tests/science.test.mjs` was written during the 2026-12 consolidation to
carry over the rules that the retired Streamlit suite
(`tests/test_dashboard.py`) used to pin, so removing the prototype did not
remove the guarantees. The Python-side rules that still apply to the pipeline
stayed where they were.

**Do not delete or weaken a test to make the suite pass.** If behaviour changed
on purpose, update the expected value and keep the assertion strong.

## Baseline

Record the pass/fail counts before and after any cleanup, and compare. The
current numbers are in `docs/reports/CODEBASE_CLEANUP_REPORT.md`.
