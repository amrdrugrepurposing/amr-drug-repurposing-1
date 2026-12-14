# Codebase cleanup report

Branch `chore/codebase-consolidation`, from `master` at `6061b5e`. Local commits
only: nothing was pushed, deployed or changed in production.

## 1. Initial condition
- Mixed UI: a 13-page Streamlit dashboard (`app/`, 6,000+ lines) beside the
  Next.js site that is the real product.
- Retired infrastructure still in the repo: Kaggle and Colab notebooks pinned to
  the old Sydney Supabase project, a GCP worker script, an abandoned Uni-Dock
  image, a dashboard Dockerfile.
- Docker files and worker requirements scattered at the repo root.
- Docs spread across the root and `docs/`, several duplicating each other.
- `D:\PROJECTS\AMR` held a second copy of every credential file, an extraction
  staging folder, Playwright scratch files and loose archives.
- Baseline (clean `HEAD` worktree): see section 9.

## 2. Final structure
```
D:\PROJECTS\AMR\
  amr-drug-repurposing-1\       the Git repository
  archives\                     handover zip, Supabase export zip, handover docx and md (untouched)
amr-drug-repurposing-1\
  web\            Next.js website, API routes, Supabase migrations, tests
  src\            Python: ingestion, chemistry, ml, docking, clinical, ranking, pipeline, batchdock, updater
  docker\         worker images only: docking\ and worker\ (Dockerfile + requirements.txt)
  configs\        config.yaml, targets.yaml
  scripts\        maintained engineering utilities
  tests\          Python tests
  models\ data\ tools\ exports\    local assets (gitignored)
  docs\           architecture, engineering, infrastructure, product (+prds), research, reports, history
  docker-compose.yml  package.json (docking command wrappers)  pyproject.toml  README.md  CLAUDE.md
```
`src/`, `configs/`, `models/`, `data/`, `tools/` stay where they are: Python
package discovery, the Docker `COPY` lines, the worker manifest and the Vercel
root directory all depend on those paths, so moving them would add risk for no gain.

## 3. Files removed (with reason)
| Removed | Reason |
| --- | --- |
| `app/` (31 files), `.streamlit/` | Streamlit dashboard; the website replaces it. Nothing in `src/` imported `app/` (checked) |
| `tests/test_dashboard.py`, `TestMissingEvidenceRendering`, `TestDataTableGuards` | Test only the removed Streamlit UI |
| `kaggle/`, `colab/`, two notebook tests | Retired notebook workflow; pinned to the retired project |
| `Dockerfile` (+ `EXPOSE 8501`) | Dashboard image |
| `docker/unidock/` | Abandoned GPU benchmark image |
| `scripts/cloud/gcp_docking_workers.sh` | GCP provisioning, replaced by the OCI plan |
| `scripts/build_demo.py`, `responsive_qa.py`, `performance_qa.py` | Dashboard-only |
| `DEMO.md`, `docs/KAGGLE_DOCKING.md` | Documented only removed things |
| Local: `_handover_extract/`, `.playwright-mcp/`, stray `web/`, duplicate env files, `*.egg-info` | Verified byte-identical duplicates or scratch; originals kept |

All removed code is recoverable from Git history (`6061b5e`).

## 4. Files relocated
`Dockerfile.docking`, `Dockerfile.worker`, `requirements-*.txt` to `docker/…`;
`docs/ARCHITECTURE.md`, `CODEBASE_MAP.md`, `WEBSITE_UI_HANDOFF.md` to
`docs/architecture/`; `BATCH_DOCKING.md`, `UPDATE_WORKER.md` to
`docs/infrastructure/`; `LABELING.md`, `LIMITATIONS.md` to `docs/research/`;
`CONTEXT.MD`, `FINAL_COMPLETION_REPORT.md`, `PPT_DESIGN_BRIEF.md` to
`docs/history/`. Every reference was rewritten; a scan finds no broken path.

## 5. Dependencies
Removed: `streamlit`, `plotly`, `py3Dmol` (no remaining importer; verified by
search). Added: `gemmi==0.7.5` to `pyproject.toml` (it was only in the worker
requirements, but `meeko` imports it, so a fresh install failed test collection).
`scipy` is kept: it is imported by ML code or required by RDKit workflows.

## 6. Code changes
- `web/tests/science.test.mjs` (new, 11 tests) and `npm run test:science`: the
  scientific display rules were pinned only by the Streamlit suite, so they were
  ported rather than lost.
- `tests/test_update_worker.py`: the renamed-model test needed a superseded model
  the handover omits. It now falls back to another real model; the assertion is
  unchanged.
- `tests/test_batchdock.py`: the worker-kind test used "kaggle"; now "cloud".
- `scripts/check_environment.py`: no longer requires Streamlit, Plotly or py3Dmol.
- Comments in `science.ts`, `batchdock/config.py`, `export_to_postgres.py` updated.
- No scientific algorithm, model or result was touched.

## 7. Audit findings (no action needed or deferred)
- **Next.js:** every `src/lib` and `src/components` module has an importer; no
  dead components found. `instrumentation.ts` is loaded by convention.
- **Python:** nine modules look unimported but are `python -m` entry points or
  lazy imports. None is dead.
- **Database access:** one website client (`web/src/lib/db/client.ts`); Python
  uses `psycopg` with `search_path` set at connect time.
- **Hard-coded labels** `kaggle`/`colab` remain in `LiveProgress.tsx`, a type
  comment, `schema.sql` and migration `0005`. Left unchanged: migrations are not
  edited, and UI strings are out of scope (TD-18).
- **Migration `0001`** comment still points at a moved doc. Left unedited on
  purpose.
- Files that must not be tracked are covered by `.gitignore`; `*.egg-info/` was added.

## 8. Docker
`docker/docking/` and `docker/worker/` built from the new locations as
`amr-docking:verify` and `amr-worker:verify` (827 MB and 1.28 GB). The existing
`:latest` images were not touched. The worker build re-ran the in-image model
integrity check, which passed. Compose config validates. No container was started.
Credentials are supplied at run time only; `.dockerignore` excludes all env files.

## 9. Test and build results
| Check | Baseline (`HEAD`, before) | After |
| --- | --- | --- |
| Python suite | 349 passed, 12 skipped, 1 failed (dashboard tests could not be collected without Streamlit and were excluded) | **342 passed, 11 skipped, 0 failed** (dashboard tests removed; the 1 baseline failure is fixed) |
| Science rule tests (web) | not present | 11 passed |
| TypeScript `tsc --noEmit` | not run before changes (tools still installing) | exit 0 |
| ESLint | not run before changes | exit 0 |
| `next build` | not run before changes | exit 0, 23 routes |
| Data-integrity suite (live site) | not run before changes | 87 of 87 passed (read-only GETs and SELECTs against production, local site on port 3222) |
| Docker images | existing images present | both rebuilt OK |

Honest caveat: the website baseline could not be captured before the cleanup
because `npm install` was still running; the web tree was only read, not changed,
apart from `science.ts` (a comment) and the new test, so the after-results are
the meaningful ones.

## 10. Security findings
See `docs/infrastructure/SECURITY.md`. No new exposure was introduced; no
credentials appear in the repository or docs (pattern scan clean). Highest open
risks: unverified password rotation, likely unencrypted website database
traffic, no read-only role.

Reconciliation: baseline 349 + 12 skipped + 1 failed = 362; after 342 + 11 + 0 = 353.
The 9 fewer tests are the 2 notebook tests and 7 Streamlit UI tests that were
removed. One fewer skip because `tools/vina.exe` exists in the real repo but not
in the baseline worktree. No test was weakened.

## 11. Remaining debt and risks
`docs/reports/TECHNICAL_DEBT_REGISTER.md` (TD-01 to TD-20).

## 11a. Git commits (local, not pushed)
`196d6fe` Port scientific display-rule tests to the website;
`8a4c8da` Remove Streamlit dashboard and Kaggle, Colab, GCP legacy integrations;
`cd67503` Move worker Dockerfiles and requirements under docker/;
`615c900` Make the renamed-model integrity test runnable without superseded models;
`3c547d1` Consolidate documentation into docs/ and update README and CLAUDE.md;
`1b53b00` Add PRDs, roadmap, product overview and cleanup reports.

## 12. PRDs created
`docs/product/prds/PRD-001` to `PRD-006`, plus `docs/product/ROADMAP.md` and
`PRODUCT_OVERVIEW.md`.

## 13. Not done
Update-worker `--check`, production smoke checks against the live Vercel site,
pushes, deploys, rotation, queue changes.

## 14. Recommended next task
Phase 2 (PRD-006): regenerate the lockfile, add CI, then TLS on a preview
deployment, a read-only role and password rotation.
