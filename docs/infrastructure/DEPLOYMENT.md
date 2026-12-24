# Deployment

| Component | Where | Updates |
| --- | --- | --- |
| Website | Yaploft project `amr-drug-repurposing` (root `web/`) on the Oracle server in Mumbai, https://amr-drug-repurposing.yaploft.tech | Built from GitHub `master` with **Redeploy** in the Yaploft dashboard |
| Database | Supabase `bszaqxmpqdhbrfoptohw`, `ap-south-1`; schemas `amr`, `docking` | Migrations in `web/supabase/migrations/`, applied by hand |
| Artifacts | Supabase Storage, private bucket `docking-artifacts` | Docking worker |
| Workers | Docker on an operator machine | `docs/infrastructure/DOCKER_WORKERS.md` |

Pooler `aws-0-ap-south-1.pooler.supabase.com`: port 6543 (transaction) for app
and workers, 5432 (session) for `pg_dump`/`psql`. The direct `db.*` host is
IPv6-only.

## Rules

- Merging to `master` does not deploy by itself: the repository belongs to another
  GitHub account than the Yaploft GitHub App, so press Redeploy after a merge.
- Use a branch and a PR; merge after build and data-integrity tests pass.
- After changing an environment variable in Yaploft, redeploy.
- Never set `AMR_DOCKING_OPS` on the hosted site.
- The site moved from Vercel on 2026-12-24; the old `vercel.app` address is disabled.
- Never edit an applied migration; add a new numbered one.
- Future worker hosting: Oracle Cloud, see
  `docs/product/prds/PRD-001-ORACLE-CLOUD-INFRASTRUCTURE.md`.
