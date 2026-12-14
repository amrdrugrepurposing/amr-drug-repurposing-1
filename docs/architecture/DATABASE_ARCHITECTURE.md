# Database architecture

Two databases, one direction of flow.

| Database | Role | Where |
| --- | --- | --- |
| `data/amr.sqlite` | **Research database.** Written by the Python pipeline (`src/db.py`). Training data, every model version, every prediction generation, docking, trials, classifications. | Local, gitignored, ~93 MB. |
| Supabase Postgres | **Production source of truth** for the website and batch docking. | Project `bszaqxmpqdhbrfoptohw`, `ap-south-1`. |

```
pipeline ──writes──▶ amr.sqlite ──scripts/export_to_postgres.py──▶ Supabase `amr`
update worker ─────────────────────────────────────────────────▶ Supabase `amr`
Supabase `amr` ──scripts/sync_predictions_from_postgres.py──▶ amr.sqlite  (worker predictions back)
docking workers ◀──claim / report──▶ Supabase `docking` + Storage `docking-artifacts`
website ──reads──▶ Supabase `amr` (views) and `docking`
```

The exporter copies values unchanged (no rounding, no defaulting, no NULL to 0)
and refuses to run if demo rows are present.

## Schemas

### `amr` — published research results

Migrations `0001`–`0004` in `web/supabase/migrations/`. Mirrors the SQLite
schema; column names are preserved so any value on the website traces back to
its research column.

| Table | Rows (2026-12-14) | Holds |
| --- | ---: | --- |
| `molecules` | 20,396 | Standardised structures (InChIKey id) |
| `drugs` | 34,009 | Approved products mapped to a molecule |
| `bioactivity` | 47,804 | ChEMBL measurements, labelled |
| `dataset_versions` / `dataset_members` | 3 / 37,361 | Frozen training sets |
| `model_versions` / `model_benchmarks` | 56 / 56 | Model registry. Four have `status = 'ACTIVE'` |
| `predictions` | 14,220 | One row per molecule x pathogen x model version |
| `docking_runs` / `docking_results` | 12 / 762 | **Legacy** docking (53 medicines, apo pocket). Kept, never mixed with batch docking |
| `clinical_queries` / `clinical_trials` | 1,864 / 54,690 | ClinicalTrials.gov lookups |
| `medicine_classes` / `medicine_indications` / `medicine_use_status` | 2,923 / 6,091 / 1,761 | Existing use; "already an antibacterial" |
| `pathogens`, `targets`, `data_sources`, `pipeline_runs`, `pipeline_errors`, `data_changes`, `schema_info` | small | Reference data and audit |

Views (`0002`): `v_active_predictions`, `v_best_docking`, `v_coverage_summary`,
`v_measured_activity`, `v_medicines`, `v_pathogen_coverage`. Each is a join or
aggregate over existing rows. They derive; they never invent.

Migration `0003` adds a statement trigger that bumps a data version on every
write, so the website's read cache invalidates when the data actually changes.

### `docking` — batch docking queue

Migration `0005`, also embedded in `src/batchdock/schema.sql` for
`python -m src.batchdock migrate`. Kept out of `amr` so the queue's constant
writes do not bump the website's data version.

| Table | Rows (2026-12-14) | Holds |
| --- | ---: | --- |
| `configurations` | 2 | Docking parameter sets keyed by `config_hash` |
| `runs` | 6 | Validation and full runs |
| `targets` / `ligands` | 4 / 1,764 | Prepared receptors and ligands |
| `jobs` | 7,063 | The queue: status, priority, `not_before`, lease, attempts |
| `results` | 3,543 | Scores and pose references |
| `artifacts` | 10,610 | Checksummed files mirrored to Storage |
| `workers` | 31 | Worker registrations and heartbeats |

Row counts come from read-only queries and change as the pipeline and workers
run. Never quote them as current; read them live.

## Access model

- Row-level security is **on for every table** in both schemas.
- The website reads through the pooler as a database role (`DATABASE_URL`).
- Workers use `AMR_DATABASE_URL` / `DOCKING_DATABASE_URL`, plus the service-role
  key for Storage.
- The Storage bucket `docking-artifacts` is private.

## Connection rules

- **Transaction pooler, port 6543**, for the app and workers.
- **Session pooler, port 5432**, for `pg_dump` and `psql` only.
- **Never issue a session `SET` through the transaction pooler.** The search
  path goes in at connect time: `connection: { search_path: "amr,public" }` in
  postgres.js (`web/src/lib/db/client.ts`) and `options=-c search_path=amr,public`
  in Python.
- `max_pipeline: 0` in the website client is deliberate. Pipelined reads through
  the pooler were measured to leave replies pending.
- TLS: see `docs/infrastructure/SECURITY.md` (open risk).

## Migration policy

Migrations are plain SQL applied by hand. Never edit an applied migration; add
the next number. Do not delete historical migrations.
