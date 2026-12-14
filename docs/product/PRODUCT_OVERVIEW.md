# Product overview

## What it is
A research system that screens already-approved medicines for AI-predicted
antibacterial activity against four drug-resistant bacteria (MRSA, *E. coli*,
*K. pneumoniae*, *M. tuberculosis*), checks molecular fit by docking, and
attaches what each medicine has already been studied for. A Next.js website
presents the results with their provenance and limits.

## What it is not
It does not establish that any medicine treats an infection. A model
probability is a hypothesis for laboratory validation. A docking score is not
evidence of efficacy. FDA approval for an existing use is not approval for a
new one. A registered trial is not a successful trial. See `CLAUDE.md` and
`docs/research/LIMITATIONS.md`.

## Components
| Component | Role |
| --- | --- |
| `web/` | Website and API (Next.js 16), deployed on Vercel |
| `src/` | Python research pipeline: ingestion, chemistry, ML, ranking, clinical |
| `src/batchdock/` + `docker/docking/` | Distributed AutoDock Vina queue and Docker worker |
| `src/updater/` + `docker/worker/` | Update worker that scores new medicines |
| Supabase | Production database and private artifact storage |
| `data/amr.sqlite` | Local research database |

## Users
Researchers and mentors reviewing candidates; the operator running the
pipeline and workers; reviewers reading the methods.

## Verified state (2026-12-14)
- Four active models match their pinned checksums.
- 1,761 approved medicines, 14,220 predictions, 54,690 trial records.
- Batch docking: 3,533 of 7,044 jobs completed, 0 workers online.
- Known gap: resistance-phenotype coverage is low (0% for *E. coli*), so models
  predict activity against the species, not the resistant phenotype.

Live numbers come from `python -m src.batchdock status` and the website; never
quote the figures above as current.

## Direction
See `docs/product/ROADMAP.md` and `docs/product/prds/`.
