# Environment variables

Every variable the maintained system reads, where it is read, and which file
supplies it. **No value appears here.** The real values live in the gitignored
env files on the operator's machine and in the Vercel and Supabase dashboards.

All of `.env.local`, `web/.env.local`, `worker.env`, `docking.env` and
`VERCEL_DATABASE_URL.local.txt` are matched by `.gitignore` (verified with
`git check-ignore -v`). Never commit one, never paste one into an issue, a log
or a chat.

## Files

| File | Read by | Purpose |
| --- | --- | --- |
| `.env.local` | repository root tooling, `docker run --env-file` | The operator's local values. Also the source for what to paste into Vercel. |
| `web/.env.local` | `next dev`, `next build` | The website's local values, including the local-only docking operations flag. |
| `worker.env` | `docker run --env-file worker.env amr-worker:latest` | The update worker. |
| `docking.env` | `docker compose` (`env_file:`) | The batch docking worker and CLI. |
| `.env.example`, `web/.env.example`, `worker.env.example`, `docking.env.example` | — | Committed templates. Keys only. |

## Database and Supabase

| Variable | Used by | Required | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | website (`web/src/lib/db/client.ts`) | yes for the website | Supabase **transaction pooler**, port 6543. The direct `db.*` host is IPv6-only and unreachable from Vercel. |
| `SUPABASE_DB_URL` | website | no | Fallback name accepted by the client. |
| `AMR_DATABASE_URL` | update worker | yes for the worker | Same connection string; the explicit name. The worker also accepts `DATABASE_URL`. |
| `DOCKING_DATABASE_URL` | batch docking (`src/batchdock/config.py`) | yes for docking | Same connection string. |
| `SUPABASE_URL` | worker, docking, website server code | yes | Project API URL. |
| `SUPABASE_SECRET_KEY` | worker, docking, website server code | yes | **Service role.** Server only. Never expose to the browser, never put it in a `NEXT_PUBLIC_*` variable. |
| `NEXT_PUBLIC_SUPABASE_URL` | browser | yes | Public by design. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser | yes | Public by design (anon key). |

Rules that the connection string must follow:

- A password containing `@` is written `%40`. Encode once — a double-encoded
  password authenticates as the wrong string and fails.
- Port 6543 is the transaction pooler, for the app and the workers. Port 5432
  is the session pooler, for `pg_dump` and `psql` restores only.
- **Never issue a session-level `SET` through the transaction pooler.** The
  search path is passed at connect time instead: the website uses
  `connection: { search_path: "amr,public" }` and the Python code passes
  `options=-c search_path=amr,public`.
- `sslmode` is **not** currently set in the connection string. See
  `docs/infrastructure/SECURITY.md`.

## Website

| Variable | Required | Notes |
| --- | --- | --- |
| `AMR_DATA_SOURCE` | yes | `postgres` in every deployment. |
| `AMR_SQLITE_PATH` | no | Research-only. Must stay unset in any deployment. |
| `AMR_DOCKING_OPS` | no | `1` enables the docking operations pages and `/api/docking/*`. **Local only — never set on Vercel.** Without it `web/src/proxy.ts` returns 404 for those routes. |
| `DOCKING_OPERATOR_TOKEN` | no | Bearer token for the queue-changing operator actions (resume, retry-failed). With no token configured those endpoints return 503, so they are disabled rather than open. Not currently set in `web/.env.local`. |
| `NEXT_RUNTIME` | — | Set by Next.js itself. |

## Python research pipeline

| Variable | Required | Notes |
| --- | --- | --- |
| `AMR_CONTACT_EMAIL` | no | Sent in the User-Agent to public APIs. Good API citizenship. |
| `AMR_DB_PATH` | no | Overrides the SQLite location. |
| `AMR_SQLITE_PATH` | no | Research database path used by tooling. |
| `AMR_VINA_BIN` | no | Absolute path to the AutoDock Vina executable. |
| `AMR_OFFLINE` | no | `1` forbids outbound network calls. |
| `AMR_MODELS_DIR` | no | Overrides the model directory (used by tests and the worker image). |
| `AMR_TEST_DATABASE_URL` | no | A **disposable** Postgres for `tests/test_batchdock.py`. Without it those tests skip. Never point it at production. |

## Update worker

| Variable | Required | Notes |
| --- | --- | --- |
| `AMR_DATABASE_URL` | yes | See above. |
| `AMR_CONTACT_EMAIL` | no | See above. |
| `AMR_MAX_NEW_MEDICINES` | no | Caps how many new medicines one run scores. |

## Batch docking worker

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `DOCKING_DATABASE_URL` | yes | — | See above. |
| `DOCKING_CONCURRENCY` | no | auto | Parallel Vina jobs. |
| `DOCKING_EXHAUSTIVENESS` | no | `8` | **Scientific parameter.** Changing it changes the configuration hash and makes results non-comparable. |
| `DOCKING_TIMEOUT` | no | `1800` | Seconds per job. |
| `DOCKING_RETRIES` | no | `2` | Retries per job. |
| `DOCKING_SHUTDOWN_GRACE` | no | `20` | Seconds to hand running jobs back to the queue. |
| `DOCKING_WORKER_KIND` | no | `local` | Free-text label recorded against the worker. Operational only. |
| `DOCKING_ARTIFACT_DIR` | no | — | Where artifacts are written. Tests use a temporary directory. |
