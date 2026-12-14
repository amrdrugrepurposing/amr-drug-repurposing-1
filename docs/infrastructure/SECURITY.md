# Security

Current posture as verified on 2026-12-14, and the open risks. Fixes are
planned in `docs/product/prds/PRD-006-SECURITY-RELIABILITY.md`.

## Verified

| Control | State |
| --- | --- |
| Env files excluded from Git | `.env.local`, `web/.env.local`, `worker.env`, `docking.env`, `VERCEL_DATABASE_URL.local.txt` all match `.gitignore` (`git check-ignore -v`). |
| No secrets in Docker images | `.dockerignore` excludes every `*.env`, `.env.*`, `*.pem`, `*-key.json`. Credentials enter at run time via `env_file:` / `--env-file`. |
| Service-role key stays server-side | `SUPABASE_SECRET_KEY` is read only by server code; the browser receives only `NEXT_PUBLIC_SUPABASE_URL` and the publishable key. |
| Row-level security | Enabled on every table in the `amr` and `docking` schemas. |
| Storage | Bucket `docking-artifacts` is private (`public = false`). |
| Docking operations not public | `web/src/proxy.ts` returns 404 for `/docking`, `/docking/*`, `/api/docking/*` unless `AMR_DOCKING_OPS=1`, which is never set on Vercel. |
| Queue-changing actions | `/api/docking/resume` and `/api/docking/retry-failed` require a Bearer token compared with `timingSafeEqual`; with no token configured they return 503 (disabled, not open). |
| Correct database | Every active connection string points at project `bszaqxmpqdhbrfoptohw` (Mumbai). No active configuration references the retired Sydney project `jmkxlfxkvlsawxtmuugr`. |

## Open risks

### 1. Database password exposure — unresolved (HIGH)

The handover recorded that the database password had been exposed and must be
rotated. Rotation has not been verified. Rotating it requires updating, in one
change window: Vercel `DATABASE_URL` (then redeploy), local `.env.local`,
`web/.env.local`, `worker.env`, `docking.env`, and recreating any running
container.

### 2. Website database traffic was unencrypted (HIGH) — fixed in code, rollout pending

**Update 2026-12-14.** The website client now passes `ssl` with the public
Supabase root CA and `rejectUnauthorized: true`, and both Python workers use
`sslmode=verify-full` against the same CA (`src/pgtls.py`, `configs/tls/`).
Verified locally: with the CA the connection works; without it, it fails with
`SELF_SIGNED_CERT_IN_CHAIN`, so verification is real. `scripts/check_db_tls.py`
reports the server still **accepts plaintext** clients, so the guarantee comes
from the client, not the server. The live site still runs the older build until
the owner approves a deploy (preview first). Rollout notes are in
`docs/reports/SECURITY_RELIABILITY_REPORT.md`. The original finding follows.

The connection string has no `sslmode` parameter, and the website's client
(`web/src/lib/db/client.ts`, postgres.js) sets no `ssl` option. postgres.js does
not negotiate TLS unless told to, so the website's queries — including the
password exchange — are probably sent in clear text between Vercel and the
Supabase pooler.

The Python side is different: libpq's default `sslmode=prefer` negotiated TLS
during verification (`ssl_in_use = True`), but `prefer` does **not** verify the
server certificate, so it is encrypted without authentication.

Fix: `sslmode=require` at minimum (`verify-full` with Supabase's CA bundle for
authentication), plus an explicit `ssl` option in the postgres.js client. This
changes production connectivity and must be tested on a preview deployment
first.

### 3. No read-only database role

Verification and status queries run as the full-privilege pooler user. A
read-only role for inspection, dashboards and the status CLI would remove the
risk that a mistaken query writes to production. Passing
`default_transaction_read_only=on` at connect time is **ignored** by the
transaction pooler, so it is not a substitute.

### 4. `DOCKING_OPERATOR_TOKEN` is unset

The local ops pages cannot trigger resume / retry. That is safe, but the
operator actions are unusable until a token is provisioned.

### 5. Credential files sit next to the repository

`D:\PROJECTS\AMR` holds plaintext copies of every credential. They are
gitignored, but a password manager or the OS credential store is the right
home for them.

## Rules

- Never print a credential value. Report a missing or invalid one by variable
  name only.
- Never put a secret in a `NEXT_PUBLIC_*` variable.
- Never commit an env file. Check `git diff --cached` before every commit.
- Never issue a session `SET` through the transaction pooler.
- Never start a production-connected worker to "test" it.
