# Database access policy

Status: **proposal.** Nothing here has been applied. Creating roles or changing
grants modifies the production database and needs the owner's approval and a
reviewed migration.

## Today

One credential, the `postgres` superuser reached through the pooler, is used by
every component. Each of them needs far less.

| Component | What it actually does | Evidence |
| --- | --- | --- |
| Website | `SELECT` only. Every query is in `web/src/lib/queries`; the client has no write path. | `web/src/lib/db/client.ts`, integrity suite is GET-only |
| Docking worker | claim and update jobs, insert results and artifact rows, in schema `docking` | `src/batchdock/queue.py` |
| Update worker | insert and update rows in `amr` (medicines, predictions, trial records, model registry, change log) | `src/updater/store.py` |
| ETL scripts | full create/replace of `amr` tables | `scripts/export_to_postgres.py`; run by the owner only |
| Migrations | DDL | `web/supabase/migrations/` |
| Diagnostics | read everything, change nothing | `scripts/check_db_tls.py`, `batchdock status` |

## Proposed roles

Names are suggestions. All are `LOGIN` roles with `NOINHERIT`, a password
rotated like the main one, and `search_path` set per role.

| Role | Grants | Used by |
| --- | --- | --- |
| `amr_web_ro` | `USAGE` on `amr`, `docking`; `SELECT` on all their tables | website on Vercel |
| `amr_diag_ro` | the same as `amr_web_ro`, plus `pg_monitor` for statistics | local diagnostics, `status`, integrity tests |
| `amr_docking_worker` | `USAGE` on `docking`; `SELECT, INSERT, UPDATE` on its tables; `SELECT` on `amr` reference tables; no `DELETE`, no DDL | docking workers |
| `amr_update_worker` | `USAGE` on `amr`; `SELECT, INSERT, UPDATE` on the tables it writes; no `DELETE`, no DDL | update worker |
| `postgres` (owner) | everything | migrations and ETL only, never put on Vercel or in a worker image |

Row-level security is already on for every table. The website role must stay
subject to it; do not grant `BYPASSRLS` to any application role.

## Rules

1. The website's `DATABASE_URL` is a `SELECT`-only role. A bug or an injection
   in a page can then read public research data and nothing else.
2. A worker holds only the role for its own schema.
3. The owner role is used from one trusted machine, never in an image or on
   Vercel.
4. One credential per component, so a leak is contained and rotation of one does
   not break the others.
5. Remote connections verify the server certificate (`sslmode=verify-full`, or
   `ssl` with the Supabase CA in the website). See `docs/infrastructure/SECURITY.md`.

## Sketch of the grants (not executed)

```sql
create role amr_web_ro login password '<set in the dashboard>' noinherit;
grant usage on schema amr, docking to amr_web_ro;
grant select on all tables in schema amr, docking to amr_web_ro;
alter default privileges in schema amr grant select on tables to amr_web_ro;
alter role amr_web_ro set search_path = amr, public;
-- RLS policies must allow select for this role; check them before applying.
```

Before applying: list the tables each worker really writes (search `insert into`
and `update` in `src/updater` and `src/batchdock`), confirm the pooler accepts
the new usernames (`role.project-ref`), and test on a Supabase branch first.

## Rollout order

1. Create `amr_diag_ro`; point diagnostics at it. No production dependency.
2. Create `amr_web_ro`; set it on a Vercel preview deployment and run the 87
   integrity tests. Only then change Production.
3. Create the two worker roles when the workers move to Oracle Cloud (PRD-001).
4. Rotate the owner password last (see the credential rotation runbook).
