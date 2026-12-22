# Roadmap

Phases, dependencies and gates. **No dates and no cost estimates are given or
implied.** Order follows dependency and risk, not a calendar.

Last reconciled: 2026-12-22 (Task 003F), against PRD-001 to PRD-012. The public
Future Vision page was removed at the client's request; these plans were not
cancelled, and the page's source is kept in `docs/history/future-vision-page/`.

## Completed tasks

| Task | Scope | Status | Record |
| --- | --- | --- | --- |
| 000 | Repository recovery | Done, verified 2026-12-14 | `docs/reports/PROJECT_INITIALIZATION_REPORT.md` |
| 001 | Codebase consolidation (Streamlit, Kaggle, Colab, GCP removed; docs and PRD-001 to 006) | Done, merged to `master` | `docs/reports/CODEBASE_CLEANUP_REPORT.md` |
| 002 | Security and reliability, first pass (lockfile, verified TLS, dependency patches, runbook, access policy) | Done, merged to `master`; owner actions open (below) | `docs/reports/SECURITY_RELIABILITY_REPORT.md` |
| 003 | AMR Intelligence 2.0: interpretation layer, nine-section dossier, `/methodology`, `/future`, model cards, PRD-007 to 011 | Done, merged to `master` | `docs/reports/TASK_003_FINAL_REPORT.md` |
| 003B | Calibration study (exploratory), docking provenance, premium UI pass, database profiling, PRD-012 | Done, merged to `master` 2026-12-15; migration 0006 applied by the owner | `docs/reports/TASK_003B_STATUS.md` |
| 003C | Release closure: clean install, production build, regression, responsive and accessibility sweep, PRD and roadmap reconciliation | Done, merged to `master` | `docs/reports/AMR_V2_RELEASE_READINESS_REPORT.md` |
| 003D | Product quality: dossier, explorer, design-system pass | Done, merged to `master` 2026-12-16 | `docs/reports/TASK_003D_PRODUCT_QUALITY_REPORT.md` |
| 003E | Final craftsmanship: hydration fix, baseline CSP, diagram legibility at 320px, chapter markers, ink title cards, `/credits`, explorer regression tests, performance measurement | Done, merged to `master` 2026-12-17 | `docs/reports/TASK_003E_FINAL_CRAFTSMANSHIP_REPORT.md` |
| 003F | Client feedback: four explorer chapters, Future Vision page removed, CSV buttons removed, approved use in the dossier header, dossier A to F, plus the redesign of overview, dashboard, methodology and credits | Done locally on `feat/client-feedback-003f`; awaiting release approval | `docs/reports/TASK_003F_CLIENT_FEEDBACK_REPORT.md` |

## Owner actions still open (from Task 002, not scheduled work)

Credential rotation, least-privilege database roles, Supabase "Enforce SSL",
security headers, backups and a restore drill. Each needs the owner's approval;
see `docs/infrastructure/CREDENTIAL_ROTATION_RUNBOOK.md` and
`docs/infrastructure/DATABASE_ACCESS_POLICY.md`. These are release blockers for
an institutional release, not for the research prototype.

## Next development priorities, in order

| # | Work | PRD | Status | Gate |
| --- | --- | --- | --- | --- |
| 1 | Database performance and reliability | PRD-006, PRD-005 | Next. Migration 0006 is applied; export pagination, refresh monitoring, backups and restore drill remain | Restore reproduces row counts; equivalence and data-integrity suites pass after every load |
| 2 | Oracle Cloud infrastructure feasibility | PRD-001 | Planned, planning only | Availability, pricing, region and ARM/x86 verified; one pilot worker completes a job, with approval |
| 3 | Standalone AMR Studio software | PRD-003 | Planned, no framework chosen | Two feasibility prototypes, then a choice; clean-machine install |
| 4 | Administration and observability | PRD-002, PRD-004 | Planned. Read-only `/docking` and `/api/health` exist | A stopped worker is detected and alerted; unauthorised requests refused |
| 5 | Institutional product capabilities | PRD-010 | Research concept | Depends on 1, 4 and the open owner actions |
| 6 | Future infrastructure and scientific review requirements | PRD-007, PRD-011, PRD-012 | Planning and governance only | Independent scientific reviewer; validated comparison protocol before any model or engine change |
| 7 | CI/CD and release engineering | PRD-006 §7 | **Deferred until separately approved** | — |

### How this matches the retired Future Vision page

The page showed **product stages**, not this work order: research prototype
(implemented), scientific intelligence website (in development), standalone
software (planned), connected cloud ecosystem (planned), institutional research
platform (research concept), broader validated research (requires validation).
The page lists Studio before cloud because that is the product's shape; the
work order puts Oracle feasibility (2) before Studio (3) because Studio's
connected features depend on knowing where the services will run. The
page is no longer public.

## Science-side rules (separate track)

Model quality and governance: PRD-007, with lifecycle rules in PRD-012. The four
production models are unchanged. Four experimental calibrated candidates exist
under `models/experimental/` and are **review-required**, not promoted. GPU
docking: PRD-011, planning only. Any model change, retraining, promotion or new
docking engine needs its own scientific review and a validated comparison
protocol, and must not mix results across engines without it.

## Phase detail (kept from the original roadmap)

- **Oracle Cloud (PRD-001).** Risks: unverified free-tier or GPU capacity; ARM
  incompatibility with the pinned Vina binary.
- **Administration (PRD-002, PRD-004).** Risks: an operator action can change
  the live queue; monitoring can load the pooler.
- **Desktop (PRD-003).** Risks: shipping Python, RDKit and Vina is large and
  platform-specific; unsigned installers.
- **Production release.** Final security review, load check against pooler
  limits, runbook, release. Needs the open owner actions above.
