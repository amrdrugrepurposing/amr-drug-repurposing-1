# Roadmap

Phases, dependencies and gates. **No dates and no cost estimates are given or
implied.** Order follows dependency and risk, not a calendar.

| Phase | Name | Status |
| --- | --- | --- |
| 0 | Repository recovery | Done and verified 2026-12-14 |
| 1 | Codebase consolidation | Current (`chore/codebase-consolidation`) |
| 2 | Infrastructure security and reliability | Next |
| 3 | Oracle Cloud infrastructure planning | Blocked by 2 |
| 4 | Worker administration and observability | Blocked by 2 and 3 |
| 5 | Standalone desktop application | Blocked by 2 and 4 |
| 6 | Website and product improvements | Can start after 2 |
| 7 | Production release and operational validation | Last |

## Phase 0 — Repository recovery (done)
Repository cloned, assets restored and verified (four model checksums match,
SQLite integrity ok, Supabase reachable, docking state read, worker images
exist). Record: `docs/reports/PROJECT_INITIALIZATION_REPORT.md`.

## Phase 1 — Codebase consolidation (current)
Remove Streamlit, Kaggle, Colab and GCP leftovers; reorganise Docker and docs;
write PRDs. Gate: Python suite, science tests, type check, lint and production
build all pass and match or improve the baseline.
Record: `docs/reports/CODEBASE_CLEANUP_REPORT.md`.

## Phase 2 — Security and reliability (PRD-006)
Progress 2026-12-14 (`docs/reports/SECURITY_RELIABILITY_REPORT.md`): lockfile
fixed; verified TLS written and tested locally; Next.js and dependency advisories
patched (0 open); credential rotation runbook and database access policy written.
Still open, needing owner approval: deploy of the TLS build, password rotation,
read-only roles. Backups and a restore drill and a staging environment remain.
**CI/CD and GitHub Actions are deferred** to a later phase by decision.

Original scope: lockfile fix and CI; TLS; read-only role; password rotation;
backups and a restore drill; staging environment.
Risks: rotation briefly interrupts the site and workers; `verify-full` can
break connections if misconfigured.
Gate: old credential rejected, TLS verified, restore reproduces row counts.

## Phase 3 — Oracle Cloud planning (PRD-001)
Verify availability, pricing, region and ARM/x86 compatibility first. Pilot one
worker, with approval.
Risks: unverified free-tier or GPU capacity; ARM incompatibility with the pinned
Vina binary.
Gate: one OCI worker completes a job and returns leased jobs when stopped.

## Phase 4 — Administration and observability (PRD-002, PRD-004)
Read-only worker and queue view, audit table, roles, health checks, alerts.
Risks: an operator action can change the live queue; monitoring can load the
pooler.
Gate: a deliberately stopped worker is detected and alerted; unauthorised
requests are refused.

## Phase 5 — Desktop application (PRD-003)
Feasibility prototypes of two approaches, then a choice, then packaging.
Risks: shipping Python/RDKit/Vina is large and platform-specific; unsigned
installers.
Gate: clean-machine install, offline browsing, worker start/stop.

## Phase 6 — Website improvements (PRD-005, PRD-008, PRD-009)
Accessibility, loading and error states, search, SEO, exports. Task 003 (branch
`feat/amr-intelligence-v2`, not deployed) adds the prediction interpretation layer,
the nine-section medicine dossier, `/methodology` and `/future`.
Gate: scientific rules suites unchanged and passing; accessibility scan clean.

## Phase 7 — Production release and validation
Final security review, load check against pooler limits, runbook, release.

## Science-side work (separate track)
Model quality and governance: PRD-007. GPU docking infrastructure assessment: PRD-011
(planning only). Long-term direction and product divisions: PRD-010.
GPU docking, scoring-function comparison and any model change need their own
scientific review and a validated comparison protocol. They are not scheduled
here and must not mix results across engines without that protocol.

## Priority order
1 Security (Phase 2). 2 Hosting plan (3). 3 Visibility (4). 4 Website (6).
5 Desktop (5). Phases 4 and 6 can overlap once Phase 2 is done.
