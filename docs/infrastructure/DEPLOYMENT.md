# Deployment

| Component | Where | Updates |
| --- | --- | --- |
| Website | Vercel project `amr-drug-repurposing-1` (root `web/`), https://amr-drug-repurposing.vercel.app | Auto-builds from GitHub `master` |
| Function region | `bom1` (Mumbai), `web/vercel.json` | |
| Database | Supabase `bszaqxmpqdhbrfoptohw`, `ap-south-1`; schemas `amr`, `docking` | Migrations in `web/supabase/migrations/`, applied by hand |
| Artifacts | Supabase Storage, private bucket `docking-artifacts` | Docking worker |
| Workers | Docker on an operator machine | `docs/infrastructure/DOCKER_WORKERS.md` |

Pooler `aws-0-ap-south-1.pooler.supabase.com`: port 6543 (transaction) for app
and workers, 5432 (session) for `pg_dump`/`psql`. The direct `db.*` host is
IPv6-only.

## Rules

- Merging to `master` deploys. Use a branch and a PR; merge after build and
  data-integrity tests pass.
- After changing a Vercel environment variable, redeploy.
- Never set `AMR_DOCKING_OPS` on Vercel.
- Never edit an applied migration; add a new numbered one.
- Future worker hosting: Oracle Cloud, see
  `docs/product/prds/PRD-001-ORACLE-CLOUD-INFRASTRUCTURE.md`.
