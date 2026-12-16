# PRD-004 — Administration and Observability

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Draft. `/api/health` exists; no alerting, audit table or roles. Roadmap priority 4. Reconciled 2026-12-16 (Task 003C) |
| Created | 2026-12-14 |

## 2. Executive summary
Add an access-controlled administration area and basic observability: system
health, worker health, database and storage reachability, logs, errors, alerts
and an audit history.

## 3. Problem statement
There is no way to know the system is healthy without running commands. A worker
can die, the database password can lapse, or the pooler can saturate, and
nobody is told.

## 4. Current implementation (verified)
- `/api/health` route exists (contents not audited in this task).
- Docker workers log to the container; `logs/` is mounted but not collected.
- Pooler reached its 200-connection limit once during normal use (noted in
  `web/src/lib/db/client.ts`), found by hand.
- No error monitoring, alerting, role model or audit log. No CI.
- Access control: the `AMR_DOCKING_OPS` flag and `DOCKING_OPERATOR_TOKEN` only.

## 5. Proposed requirements
A protected admin dashboard plus metrics, logs and alerts, with roles.

## 6. Goals
Detect failures early; one health view; recorded operator actions.

## 7. Non-goals
Public status page; user accounts for the public site; analytics on readers.

## 8. Target users
Project owner, engineers, a read-only mentor role.

## 9. User stories
- See database, storage, queue and worker health on one page.
- Get an alert when no worker has heartbeated for a set time or errors spike.
- Review who changed what.

## 10. Functional requirements
1. Health checks: Postgres reachable, schemas present, Storage bucket reachable,
   queue depth, worker heartbeat age, last update-worker result.
2. Roles: admin, operator, read-only. Server-side enforcement.
3. Log search for workers and the website.
4. Error capture with release tagging.
5. Alerts with thresholds.
6. Audit history (shared with PRD-002).

## 11. Non-functional requirements
Checks are read-only and cheap. Alerting does not depend on the thing it monitors.
Retention periods stated.

## 12. Architectural considerations
Reuse `/api/health`. Choose between hosted tooling and a small in-house view;
compare cost and operations load. Use a read-only database role for checks.

## 13. Dependencies
PRD-001 (hosting), PRD-006 (read-only role, credentials).

## 14. Security considerations
Admin area never public; authenticate and authorise server-side; log redaction
so credentials never reach logs; least-privilege read-only role.

## 15. Risks and limitations
Alert fatigue; monitoring can itself overload the pooler; cost of hosted tools.

## 16. Acceptance criteria
Health page reflects a deliberately stopped worker within the threshold; an
alert fires on that; unauthorised access returns 401/403; no secret is logged.

## 17. Testing requirements
Fault-injection against a test database. Redaction tests.

## 18. Implementation milestones
1. Health endpoint review and read-only role. 2. Admin page. 3. Roles.
4. Logs and errors. 5. Alerts.

## 19. Open questions
Hosted vs self-run tooling? Who receives alerts? Retention?

## 20. Estimated complexity
Medium to high.

## 21. Dependencies on other PRDs
PRD-001, PRD-002, PRD-006.

## Cross-references (added 2026-12-14)
- Hardware utilisation, service health and version visibility for CPU and GPU compute are described in PRD-011.
- Long-term direction: PRD-010 (Future Vision and Platform Expansion).
