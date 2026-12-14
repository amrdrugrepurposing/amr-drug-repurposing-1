# Data flow

How a medicine becomes a row on the website. The module-level detail is in
`SYSTEM_ARCHITECTURE.md`; table detail in `DATABASE_ARCHITECTURE.md`.

```
ChEMBL ──┐                              ┌─▶ ClinicalTrials.gov
FDA Orange Book ─┤                      │
openFDA labels ──┴─▶ ingest ─▶ process ─▶ train ─▶ predict ─▶ dock ─▶ clinical ─▶ classify
                         │         │         │         │        │          │          │
                         └─────────┴─────────┴─────────┴────────┴──────────┴──────────┘
                                         data/amr.sqlite  (research database)
                                                   │
                       scripts/export_to_postgres.py (values copied unchanged)
                                                   ▼
                                  Supabase Postgres  `amr` schema ──▶ website
                                                   ▲
              update worker (Docker) ──────────────┘  scores new medicines,
                                                      ACTIVE models only
              docking worker (Docker) ◀──queue──▶ Supabase `docking` + Storage
```

## Stages (`python -m src.pipeline.<stage>`)
| Stage | Reads | Writes |
| --- | --- | --- |
| ingest | ChEMBL, Orange Book | `bioactivity`, `drugs`, raw payloads |
| process | `bioactivity` | standardised `molecules`, labels, frozen datasets |
| train | dataset | `model_versions`, `model_benchmarks`, `models/*.joblib` |
| predict | ACTIVE models | `predictions` (one generation per model version) |
| dock | library | legacy docking tables (53 medicines) |
| clinical | medicine names | `clinical_queries`, `clinical_trials` |
| classify | ChEMBL ATC, openFDA | `medicine_classes`, `medicine_indications`, `medicine_use_status` |

Training and retraining are research actions and out of scope for software
maintenance; do not run them to "test" anything.

## Batch docking
1,761 medicines x 4 targets = 7,044 jobs in `docking.jobs`. Workers claim a job
with a lease, run Vina, upload poses and logs to the `docking-artifacts` bucket
(SHA-256 verified) and write the score to `docking.results`. A crashed worker's
lease expires and the job returns to the queue. Scope is the top-1,000
medicines by maximum ACTIVE-model probability
(`data/docking/top1k_selection.json`); the rest are held with
`not_before = 2100-01-01`.

## Website reads
Pages read `amr` views through one pooled client. A data-version trigger
(migration `0003`) invalidates the read cache when any `amr` table changes.
Docking pages and `/api/docking/*` exist only where `AMR_DOCKING_OPS=1`.

## Invariants
- Only ACTIVE models' predictions are shown; one current prediction per
  medicine per pathogen.
- Only the four modelled bacteria show a probability.
- Legacy and batch docking are never mixed.
- The research database and production are reconciled by copying, never
  transforming.
