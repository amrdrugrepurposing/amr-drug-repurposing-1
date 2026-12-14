# Credential rotation runbook

Status: **prepared, not executed.** Rotation changes production access and needs
the project owner's approval. Nothing here has been run.

## Why

The 2026-10-27 handover listed "rotate the Supabase database password" as an open
action, and the password travelled in a chat-shared package. A password can only
be proven rotated by the Supabase dashboard (project settings, database); from
this repository there is no way to check, so **treat it as not rotated**.
Rotate it, and the Supabase secret key, before real use resumes.

## What holds each credential

| Credential | Where it lives | Consumer |
| --- | --- | --- |
| Database password (inside the pooler URL) | `web/.env.local` as `DATABASE_URL`; `docking.env` as `DOCKING_DATABASE_URL`; `worker.env` as `AMR_DATABASE_URL`; Vercel project env `DATABASE_URL`; `VERCEL_DATABASE_URL.local.txt` | website, docking workers, update worker, `scripts/export_to_postgres.py`, `scripts/sync_predictions_from_postgres.py` |
| Supabase secret key | `web/.env.local`, `docking.env` as `SUPABASE_SECRET_KEY` | docking artifact upload (`src/batchdock`), local artifact download route |
| Publishable key | `web/.env.local`, Vercel | public by design; not a secret, no rotation needed |
| `DOCKING_OPERATOR_TOKEN` | not set | operator actions return 503 until set |

Copies that must also be changed or destroyed: the original zip
`archives/AMR_Handover_2026-10-27.zip` (contains the old values), any chat or
email that carried the package, and Docker images only if a URL was ever baked in
(`.dockerignore` excludes env files; the images were built without them).

## Before you start (owner)

1. Pick a quiet time. No docking workers are running, so the only live consumer
   is the Vercel site.
2. Have the Vercel dashboard and the Supabase dashboard open.
3. Generate the new password in a password manager. Use letters and digits only,
   which avoids URL encoding mistakes. If a symbol is unavoidable, encode it once
   (`@` is `%40`); never double-encode.

## Steps

1. **Supabase**: Project settings, Database, reset the database password. The
   old password stops working immediately. The website is down from here until
   step 3 completes.
2. **Local files** (never paste a value into chat or a commit): edit
   `web/.env.local`, `docking.env`, `worker.env` and
   `VERCEL_DATABASE_URL.local.txt`, replacing only the password in each URL.
3. **Vercel**: Project settings, Environment Variables, update `DATABASE_URL`
   for Production and Preview, then redeploy the current production deployment
   (a redeploy picks up the new value; changing the variable alone does not).
4. **Secret key**: Supabase dashboard, API keys, create a new secret key, update
   `SUPABASE_SECRET_KEY` in `web/.env.local` and `docking.env`, then revoke the
   old one. The website does not need it in production; leave it unset on Vercel.
5. **Destroy old copies**: delete the old zip and message copies once the new
   values are confirmed.

## Verify (all read-only)

```bash
python scripts/check_db_tls.py --env-file docking.env --var DOCKING_DATABASE_URL
python -m src.batchdock status                       # with docking.env exported
cd web && npm run test:data                          # 87 tests against the site
curl -s https://<production-site>/api/health         # ok:true and a row count
```

A failed login after step 1 names the variable that still holds the old password.
Roll forward by fixing that file; there is no rolling back a reset.

## After

Record the date of rotation in `docs/reports/TECHNICAL_DEBT_REGISTER.md` (TD-01)
and close it. Do not record the password, its length or any part of it.
