# Project initialization report

Date: 2026-12-14. Status per item is **VERIFIED**, **FAILED**, **BLOCKED** or
**NOT RUN**, based on evidence gathered in the session. No credential values
appear here.

## Workspace
| Item | Status | Evidence |
| --- | --- | --- |
| Handover archive extracted | VERIFIED | `AMR_Handover_2026-10-27.zip` (8,489 entries) extracted to staging; originals kept in `D:\PROJECTS\AMR\archives\` |
| Git workspace | VERIFIED | Cloned `amrdrugrepurposing/amr-drug-repurposing-1`; `master` is `6061b5e`, two commits past handover `547b929`; only `web/src/components/shell/Footer.tsx` differs from the snapshot |
| Research assets restored | VERIFIED | `data/`, `models/`, `tools/vina.exe`, `exports/` copied without overwriting; top-1k selection, held-jobs and priority JSON present |
| Env files placed and ignored | VERIFIED | `.env.local`, `web/.env.local`, `docking.env`, `worker.env`, `VERCEL_DATABASE_URL.local.txt` match `.gitignore` (`git check-ignore -v`) |

## Software
| Tool | Version |
| --- | --- |
| Git | 2.54.0 |
| Python | 3.14.3 (venv `.venv`) |
| Node.js / npm | 24.22.1 / 11.19.1 |
| Docker / Compose | 29.8.0 / v5.5.1 |
| WSL | installed, default version 2 |
| `psql` | not installed |

Python venv: **VERIFIED**. `pip install -e ".[dev]"` succeeded; rdkit 2026.3.6,
numpy 2.5.3, scikit-learn 1.9.1, pandas, psycopg 3.3.6, meeko 0.8.0, gemmi 0.7.5,
pytest 9.1.1. `gemmi` was missing from `pyproject.toml` (meeko imports it) and
was added.

Website dependencies: **VERIFIED with a workaround**. `npm ci` **FAILED**
(lockfile missing `@emnapi/runtime` and `@emnapi/core`); `npm install --no-save`
succeeded and left the lockfile untouched.

## Hardware
8 logical CPUs (Intel, family 6 model 165), 16 GB RAM, NVIDIA GeForce GTX 1650
with 4 GB VRAM (driver 621.47, compute capability 7.5). Docker GPU passthrough:
**VERIFIED** (`nvidia-smi` ran inside `nvidia/cuda:12.4.1-base`). Disk free: C
120.8 GB, D 172.7 GB.

## Database (Supabase)
| Check | Status | Evidence |
| --- | --- | --- |
| Correct project | VERIFIED | Pooler user ref `bszaqxmpqdhbrfoptohw`, host `aws-0-ap-south-1.pooler.supabase.com:6543`; the retired project ref is absent from every connection string |
| Authentication, connectivity | VERIFIED | Server PostgreSQL 17.11 |
| Encryption in use | VERIFIED (not authenticated) | Python connection reported SSL in use; no `sslmode` in the URL, so certificates are not verified |
| Schemas | VERIFIED | `amr` and `docking` |
| Row-level security | VERIFIED | Enabled on every table |
| Active models | VERIFIED | `RF-ecoli-v4`, `RF-kpneumoniae-v5`, `RF-mrsa-v4`, `RF-mtb-v5` |
| Storage | VERIFIED | Bucket `docking-artifacts`, private; 10,610 objects |
| Read-only role | NOT AVAILABLE | Pooler ignored `default_transaction_read_only`; queries run were `SELECT` only |

Counts: `amr.molecules` 20,396; `drugs` 34,009; `bioactivity` 47,804;
`predictions` 14,220; `clinical_trials` 54,690; `medicine_use_status` 1,761;
`docking.jobs` 7,063; `docking.results` 3,543; `docking.artifacts` 10,610.

## Research assets
- Four active models vs `src/updater/model_manifest.json`: **VERIFIED**, all
  SHA-256 values match (also re-checked inside the built worker image).
- `data/amr.sqlite`: **VERIFIED**, `PRAGMA integrity_check` = ok, 20,496 molecules
  and 1,761 library medicines.
- Superseded model files absent by design.

## Docker
- Existing images `amr-docking:latest` and `amr-worker:latest` found: **VERIFIED**.
  Not rebuilt or replaced.
- `docker compose config -q`: **VERIFIED**.
- Fresh builds from the reorganised files under `:verify` tags: **VERIFIED**
  (see the cleanup report). No container was started.
- Update-worker `--check` and a real run: **NOT RUN** (the check connects to
  production; left for the owner).

## Docking state (read-only `batchdock status`)
Run `FUL-20261003-071109-4456f1`, AutoDock Vina 1.2.5, config `5965905fa46e4af8`.
7,044 jobs: 3,533 completed, 3,478 queued, 1 docking failed, 32 ligand-preparation
failed, 0 running. 859 of 1,761 medicines processed. **0 workers online.**
Identical to the handover snapshot, so nothing has changed since.

2,140 queued jobs are held (`not_before` 2100-01-01); 1,338 queued top-1,000 jobs
are claimable. Job 4976 is `DOCKING_FAILED` and has **not** been requeued. No job
was released, requeued or modified.

## Website
Local server on `http://localhost:3222`: **VERIFIED** (home and `/api/health`
returned HTTP 200). Results of the type check, lint, build and data-integrity
suite are in `CODEBASE_CLEANUP_REPORT.md`.

## Blockers and risks
See `docs/infrastructure/SECURITY.md` and `TECHNICAL_DEBT_REGISTER.md`. Highest:
unverified password rotation (TD-01), likely unencrypted website database
connection (TD-02), no read-only role (TD-03).

## Not done by design
No production write, migration, queue change, worker start, credential rotation,
push or deploy.
