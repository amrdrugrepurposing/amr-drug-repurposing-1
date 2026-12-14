# Docker workers

Docker runs the **backend workers only**. The website runs with `next dev`
locally and deploys to Vercel; it is never containerised.

Two images are maintained:

| Image | Built from | What it does | Detail |
| --- | --- | --- | --- |
| `amr-docking:latest` | `docker/docking/Dockerfile` | Batch molecular docking. AutoDock Vina 1.2.5, claims jobs from the Postgres queue in the `docking` schema, uploads artifacts to Supabase Storage. | `docs/infrastructure/BATCH_DOCKING.md` |
| `amr-worker:latest` | `docker/worker/Dockerfile` | Update worker. Sweeps ChEMBL and the FDA Orange Book, scores new medicines with the four ACTIVE models (baked into the image), writes to Supabase. | `docs/infrastructure/UPDATE_WORKER.md` |

`docker-compose.yml` defines the docking services only. The update worker is
built and run directly with `docker build` / `docker run`, because it is a
one-shot job rather than a long-lived service.

## Compose services

| Service | Profile | Purpose |
| --- | --- | --- |
| `docking-worker` | default | The long-lived worker. `restart: unless-stopped`, 40 s stop grace so running Vina jobs finish or are handed back to the queue. |
| `docking` | `cli` | One-shot CLI: `migrate`, `prepare`, `validation-run`, `enqueue`, `status`, `resume`, `pause`, `retry-failed`, `validate`. |
| `docking-testdb` | `test` | Throwaway `postgres:16-alpine` on a tmpfs. |
| `docking-test` | `test` | The batch docking tests against that throwaway database. |

## Lifecycle

```powershell
# Build
docker compose build docking-worker
docker build -f docker/worker/Dockerfile -t amr-worker:latest .

# Validate configuration without resolving secrets to stdout
docker compose config -q

# Read-only: safe at any time
docker compose run --rm docking status

# Start / stop the worker (claims live jobs — see the warning)
$env:DOCKING_CONCURRENCY=8; $env:DOCKING_TIMEOUT=10800
docker compose up -d docking-worker
docker compose logs -f --tail 50 docking-worker
docker compose stop docking-worker

# Update worker: check, then dry run, then a real run
docker run --rm --env-file worker.env amr-worker:latest --check
docker run --rm --env-file worker.env amr-worker:latest --dry-run
```

The npm scripts in the root `package.json` wrap these same commands.

## Operational warnings

- **Starting `docking-worker` immediately claims jobs and writes results.** It
  is a production workload. Do not start it to "test that it works".
- **A real update-worker run writes to Supabase.** `--check` is non-mutating;
  `--dry-run` is next; only then a real run.
- Update-worker exit codes: `0` ok, `1` some medicines failed, `2`
  configuration, `3` database unreachable, `5` model integrity.
- Whenever `src/updater/`, `src/ingestion/` or `src/chemistry/` changes,
  **rebuild the worker image and recreate the container** — the models and code
  are baked in.
- The update worker does not classify new medicines. Run
  `python -m src.pipeline.classify` afterwards, or a new medicine reads
  "not yet checked".
- `DOCKING_EXHAUSTIVENESS` is a scientific parameter. Changing it changes the
  configuration hash and makes results non-comparable with the existing 3,543.

## Build context and secrets

`.dockerignore` keeps the context small and keeps secrets out of it: every
`*.env`, `.env.*`, `*.pem` and `*-key.json` is excluded, along with `web/`,
`data/`, `.venv/`, `node_modules/`, `.git/` and the documentation. Only the
four ACTIVE model artifacts are allowed through `models/`.

Credentials reach a container at **run time** through `env_file:` or
`--env-file`, never through a build argument and never baked into a layer.

## Removed during the 2026-12 consolidation

- `Dockerfile` — the Streamlit dashboard image. The dashboard was retired.
- `docker/unidock/` — a benchmark-only Uni-Dock GPU image, an abandoned
  experiment. GPU docking is planned properly in
  `docs/product/prds/PRD-001-ORACLE-CLOUD-INFRASTRUCTURE.md`; the retired image
  is recoverable from Git history if that work resumes.
- `scripts/cloud/gcp_docking_workers.sh` — Google Compute Engine worker
  provisioning. Future cloud work targets Oracle Cloud.
