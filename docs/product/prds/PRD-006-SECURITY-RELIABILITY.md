# PRD-006 — Infrastructure Security and Reliability

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | In progress: lockfile, TLS code, dependency patches, runbook and access policy done; TLS build merged to `master`. Open: credential rotation, least-privilege roles, Supabase "Enforce SSL", security headers, backups and restore drill. CI/CD **deferred**. Reconciled 2026-12-16 (Task 003C) |
| Created | 2026-12-14 |

## 2. Executive summary
Close the open security findings and add the reliability basics (backups,
recovery, environment separation) before any scale-out.

## 3. Problem statement
Findings verified on 2026-12-14 (`docs/infrastructure/SECURITY.md`): the
database password was exposed at handover and rotation is unconfirmed; the
website's database connection probably runs without TLS; there is no read-only
role; credentials live in plaintext files; there is no CI or dependency scan.

## 4. Current implementation (verified)
- Env files gitignored; Docker contexts exclude secrets; RLS on every table;
  private storage bucket; docking ops and operator actions gated.
- No `sslmode` in the connection string and no `ssl` option in
  `web/src/lib/db/client.ts`. Python connections negotiate TLS but do not verify.
- A full dump and storage export exist (`AMR_Supabase_Export_2026-10-27.zip`),
  now 7 weeks old. No scheduled backup is documented.
- `npm ci` fails (lockfile out of sync). No lint/type/test automation.
- One environment: production only.

## 5. Proposed requirements
Rotate, encrypt, restrict, back up, separate, scan.

## 6. Goals
Authenticated TLS everywhere; no shared super-user credential in daily use;
tested restore; a staging path.

## 7. Non-goals
Compliance certification; changing the scientific data.

## 8. Target users
Owner and engineers.

## 9. User stories
- I can rotate the database password in one documented procedure.
- I can restore from a backup and prove it.
- I can test a change without touching production.

## 10. Functional requirements
1. Rotate the database password and update Vercel, local env files, containers.
2. Set `sslmode=require`, then `verify-full` with the CA bundle; add `ssl` to
   the postgres.js client; test on a preview deployment first.
3. Create a read-only role for inspection, status and monitoring.
4. Move credentials to a password manager or secret store.
5. Scheduled backups of Postgres and the Storage bucket; documented, tested restore.
6. A separate non-production Supabase project or branch.
7. CI: type check, lint, tests, build, dependency audit. (Deferred until separately approved: roadmap priority 7.)
8. Regenerate `package-lock.json` so `npm ci` works.
9. Incident response checklist (credential leak, data corruption, worker abuse).

## 11. Non-functional requirements
Zero data loss on rotation; recovery time objective stated and tested; no
secret in logs or images.

## 12. Architectural considerations
The transaction pooler ignores `default_transaction_read_only`, so read-only
access needs a real role. Rotation order: new secret first, update consumers,
redeploy, then revoke the old one.

## 13. Dependencies
Supabase dashboard access; Vercel access. Gates PRD-001 and PRD-004.

## 14. Security considerations
Rotation changes production access: it needs owner approval and a maintenance
window. Never commit an env file; scan history for leaked secrets.

## 15. Risks and limitations
Rotation briefly breaks the site and any running worker. Enforcing `verify-full`
can cause connection failures if the CA bundle is wrong. Restore tests need a
scratch project.

## 16. Acceptance criteria
Old password rejected; TLS verified on website and workers; read-only role
cannot write; a restore from backup reproduces row counts; CI passes on a clean
clone; `npm ci` succeeds.

## 17. Testing requirements
Preview-deployment connection test; restore drill into a scratch project;
negative test that the read-only role is refused writes.

## 18. Implementation milestones
1. Lockfile (done; CI deferred). 2. TLS on preview. 3. Read-only role. 4. Rotation.
5. Backup and restore drill. 6. Staging environment.

## 19. Open questions
Who owns Supabase and Vercel accounts after the handover? Backup frequency and
retention? Is a paid Supabase tier acceptable for point-in-time recovery?

## 20. Estimated complexity
Medium.

## 21. Dependencies on other PRDs
Blocks PRD-001 and PRD-004. Informs PRD-003.

## Cross-references (added 2026-12-14)
- Compute governance, access control and approval gates for any GPU infrastructure are in PRD-011 section 15 and 19. Model governance is PRD-007.
- Long-term direction: PRD-010 (Future Vision and Platform Expansion).
