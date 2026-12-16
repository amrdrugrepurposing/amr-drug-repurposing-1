# Security audit — Task 003D

Application-level review of the web codebase, performed locally against the
production build. No intrusive testing was performed against production
infrastructure, and no credential was rotated, printed or read into a report.

Two lists: what was fixed in code during this task, and what remains with the
project owner because it is an infrastructure action this task is not
permitted to take.

---

## Fixed in this task

### S-001 · Security response headers were absent

`web/next.config.ts` now sets, for every route:

| Header | Value |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |

and `X-Robots-Tag: noindex` on `/api/:path*`, so API responses are not
indexed.

Verified live with `curl -sI http://localhost:3300/` against the production
server: all six present.

**No Content-Security-Policy is set.** This is deliberate and recorded rather
than faked: Next.js injects inline bootstrap scripts, so a correct policy
needs a per-request nonce issued from middleware. Adding `unsafe-inline`
instead would be a policy that looks like protection and is not. The
middleware work is listed below as outstanding.

### S-002 · Unbounded query parameter on two API routes

`/api/search` and `/api/conditions` passed the `q` parameter to the database
with no length bound. Both queries are parameterised, so this was never an
injection path; it was an unnecessary cost and a denial-of-service surface.
`q` is now capped at 80 characters, matching the client's own limit.

### S-003 · Search highlighting used no HTML injection path

Reviewed rather than fixed, and recorded because it is the obvious place for
one: the Research Explorer highlights matches by splitting the string and
rendering `<mark>` elements as React children. There is no
`dangerouslySetInnerHTML` anywhere in `web/src`.

---

## Reviewed and found sound

- **SQL injection.** Every query goes through the parameterised helpers in
  `web/src/lib/db`. The one place where SQL is composed (`candidateFilter` in
  `lib/queries/repurposing.ts`) appends placeholders, never values; the new
  `shareClassWith` option follows the same pattern.
- **Secrets.** No credential appears in a Git-tracked file. The client bundle
  carries no `NEXT_PUBLIC_` variable holding a secret. Error pages say what
  failed without exposing a connection string, a query or a stack.
- **Database transport.** The Supabase connection pins its CA
  (`SUPABASE_ROOT_CA`) and verifies the certificate; TLS connectivity was
  confirmed by a read-only query.
- **Path traversal.** `/api/structure/[moleculeId]` and
  `/api/docking/artifacts/[artifactId]` look their argument up in the database
  rather than resolving it against the filesystem.
- **Unsafe external links.** External links carry `rel="noreferrer"`.
- **Redirects.** No route redirects to a user-supplied URL.
- **Structure SVGs** are served with `Content-Security-Policy: default-src
  'none'; style-src 'unsafe-inline'` and `X-Content-Type-Options: nosniff`, so
  a drawing cannot carry script.

---

## Outstanding — owner-controlled

These are infrastructure or policy actions. This task is not authorised to
perform any of them, and none has been performed.

1. **Credential rotation.** The database credentials used during development
   have not been rotated since Task 002.
2. **A restricted database role.** The website still connects with a role that
   has more privilege than a read-mostly site needs.
3. **Supabase "Enforce SSL".** Pinning the CA client-side does not stop a
   non-TLS connection being accepted server-side; the project setting should be
   enabled.
4. **Backup and recovery rehearsal.** Backups exist; a restore has not been
   rehearsed.
5. **A real Content-Security-Policy**, issued with a per-request nonce from
   middleware (see S-001).
6. **The `semver` advisory.** It is reachable only through a development
   dependency. No compatible upgrade exists that does not pull a breaking
   major, so it was not forced. It does not affect the production bundle.

Severity of 1–4 is the owner's judgement: this is a public, read-only research
site holding no personal data, which lowers the impact of each, but none of
them should stay open indefinitely.
