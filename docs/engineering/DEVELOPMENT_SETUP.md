# Development setup

The maintained system is the **Next.js website** plus the **Python research
pipeline** and its two **Docker workers**. The Streamlit dashboard was removed
during the 2026-12 consolidation; see `docs/reports/CODEBASE_CLEANUP_REPORT.md`.

## Prerequisites

| Tool | Version used | Notes |
| --- | --- | --- |
| Python | 3.11+ (3.14 in use) | `pyproject.toml` requires `>=3.11`. |
| Node.js | 24.x | |
| npm | 11.x | |
| Git | 2.x | |
| Docker Desktop | 29.x, Compose v5 | Needed only for the workers. |
| AutoDock Vina | 1.2.5 | `tools/vina.exe` on Windows; the docking image fetches its own. |
| PostgreSQL client | optional | `psql` / `pg_dump` for session-pooler work (port 5432). Not installed here. |

## Python

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
```

Verify the install:

```powershell
.\.venv\Scripts\python.exe -c "import rdkit, sklearn, numpy, pandas, psycopg, meeko; print('ok')"
.\.venv\Scripts\python.exe scripts/check_environment.py
```

Pinned versions are deliberate. `rdkit`, `numpy`, `scikit-learn` and `joblib`
must match the versions recorded in `src/updater/model_manifest.json`, or the
update worker refuses to load the model artifacts. Do not upgrade them casually.

## Website

```powershell
cd web
npm install          # see the lockfile note below
npm run dev -- --port 3222
```

Then open `http://localhost:3222`.

**Lockfile note.** `npm ci` currently fails: `package-lock.json` is missing the
optional `@emnapi/runtime` and `@emnapi/core` entries that npm 11 expects, so
the lockfile and `package.json` are considered out of sync. Until it is
regenerated, install with `npm install --no-save`, which honours the locked
versions without rewriting the file. Tracked in
`docs/reports/TECHNICAL_DEBT_REGISTER.md`.

Scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint. |
| `npm run test:data` | Data-integrity suite against a running site (`BASE_URL`). |
| `npm run test:science` | Unit tests for the scientific display rules. |
| `npx tsc --noEmit` | Type check. |

## Environment files

See `docs/engineering/ENVIRONMENT_VARIABLES.md`. All of them are gitignored.
Copy from the `*.example` templates and fill in from the Supabase and Vercel
dashboards or a password manager — never from a shared drive.

## Database

Supabase (project `bszaqxmpqdhbrfoptohw`, region `ap-south-1`) is the source of
truth for the website and batch docking. `data/amr.sqlite` is the local
research database. The two are kept in step by
`scripts/export_to_postgres.py` and `scripts/sync_predictions_from_postgres.py`.

Connect through the **transaction pooler** on port 6543 and never issue a
session `SET` through it. See `docs/architecture/DATABASE_ARCHITECTURE.md`.

## Workers

Both run in Docker and both talk to production. Build and inspect them freely;
starting them changes live data.

```powershell
docker compose build docking-worker                 # batch docking image
docker build -f docker/worker/Dockerfile -t amr-worker:latest .   # update worker image
docker compose run --rm docking status              # read-only queue status
```

See `docs/infrastructure/DOCKER_WORKERS.md` for the lifecycle, and
`docs/infrastructure/BATCH_DOCKING.md` / `docs/infrastructure/UPDATE_WORKER.md`
for what each one does.

## Tests

See `docs/engineering/TESTING_STRATEGY.md`.
