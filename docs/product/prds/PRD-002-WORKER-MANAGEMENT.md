# PRD-002 — Worker Management Platform

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Draft. Read-only `/docking` status page and `/api/docking/*` exist; no admin console, audit log or worker control UI. Roadmap priority 4. Reconciled 2026-12-16 (Task 003C) |
| Created | 2026-12-14 |
| Scope | Software only. No new scientific computation. |

## 2. Executive summary
Give the operator one place to see, register and control the docking and update
workers and the job queue, instead of CLI commands and a local-only ops page.

## 3. Problem statement
Worker state is visible only through `python -m src.batchdock status` and the
local ops pages. There is no registration, no access control beyond a single
token, no log view and no audit trail.

## 4. Current implementation (verified)
- `docking.workers` table (31 registrations) with heartbeats; `docking.jobs` with
  status, priority, `not_before`, lease and attempts.
- `/api/docking/status`, `/api/docking/results`, `/api/docking/results/[jobId]`
  and `/docking`, `/docking/[jobId]` pages, enabled only where `AMR_DOCKING_OPS=1`
  (404 otherwise via `web/src/proxy.ts`).
- Operator actions `resume` and `retry-failed` guarded by `DOCKING_OPERATOR_TOKEN`
  (unset today, so disabled).
- CLI: `status`, `resume`, `pause`, `retry-failed`, `validate`, `calibrate`.
- No update-worker status visibility, no log viewer, no audit log.

## 5. Proposed requirements
A protected administration area showing worker health, queue state and run
history, with audited, confirmed actions.

## 6. Goals
Visibility of every worker; safe, audited operator actions; one source of truth.

## 7. Non-goals
Changing how jobs are scored; auto-scaling; replacing the queue.

## 8. Target users
Project owner, engineers.

## 9. User stories
- See which workers are online, their slots, last heartbeat and kind.
- See queue counts by status and the held (`not_before` 2100) set.
- Pause, resume or requeue a failed job with a confirmation and a recorded reason.

## 10. Functional requirements
1. Worker list: id, kind, session label, slots, heartbeat age, online/stale.
2. Queue summary and per-job detail including error message.
3. Actions: pause, resume, retry-failed (per job). Each needs confirmation.
4. Update-worker run history and last `--check` result.
5. Audit record of who did what and when.
6. Never expose the held-job release without an explicit second confirmation.

## 11. Non-functional requirements
Read paths must not write. Actions are idempotent. Latency under 2 s for status.

## 12. Architectural considerations
Reuse existing routes and `web/src/lib/queries/docking.ts`. Add an audit table in
a new migration. Authentication choice belongs to PRD-004.

## 13. Dependencies
PRD-004 (RBAC and audit), PRD-006 (security).

## 14. Security considerations
Never public. Server-side authorisation, not only a hidden route. Actions use
the existing token pattern until real auth exists. No service-role key in the
browser.

## 15. Risks and limitations
An action bug could change the live queue. Stale heartbeats may be misread as
offline. Two operators could act at once.

## 16. Acceptance criteria
Status page matches `batchdock status`; an unauthenticated request to any
action returns 401/503; every action writes an audit row; read-only mode exists.

## 17. Testing requirements
Run against the disposable test Postgres, never production. Unit-test the
authorisation path.

## 18. Implementation milestones
1. Read-only worker and queue view. 2. Audit table. 3. Authenticated actions.
4. Update-worker view.

## 19. Open questions
Who are the operators? Keep a CLI-only fallback? Retention for audit rows?

## 20. Estimated complexity
Medium.

## 21. Dependencies on other PRDs
PRD-004, PRD-006; hosting from PRD-001.

## Cross-references (added 2026-12-14)
- Workers for any alternative docking engine must follow the worker-management rules here; see PRD-011.
- Long-term direction: PRD-010 (Future Vision and Platform Expansion).
