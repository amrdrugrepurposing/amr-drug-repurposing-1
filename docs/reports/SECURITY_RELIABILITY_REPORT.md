# Security and reliability report (Task 002)

Branch `chore/security-reliability`, from `chore/codebase-consolidation`
(7 cleanup commits verified). Local commits only: nothing pushed, deployed or
changed in production. CI/CD and GitHub Actions are **deferred** by decision.

## 1. Issues identified and resolved

| # | Issue | Result |
| --- | --- | --- |
| 1 | `npm ci` failed: lockfile missing `@emnapi/core` and `@emnapi/runtime` | **Resolved** |
| 2 | Website database connection had no TLS settings | **Fixed in code**, production rollout pending |
| 3 | Python workers used `sslmode=prefer`: encrypted but certificate not verified | **Fixed in code** |
| 4 | Next.js 16.3.5 had critical remote-code-execution and cache advisories; sharp, source-map-js, zod and others also flagged | **Resolved**, `npm audit` reports 0 |
| 5 | Pillow 12.3.0 had 21 advisories | **Resolved** (13.0.0, floor pinned) |
| 6 | Unused duplicate of production secrets in root `.env.local` | **Removed** |
| 7 | No `docking.env.example`; stale or missing variables in `web/.env.example` | **Resolved** |
| 8 | Removed Streamlit tests left the docking denominator untested | **Restored** as a web test |
| 9 | Password exposure at handover; rotation unverifiable | **Open**, runbook written, needs owner |
| 10 | One superuser credential for every component | **Open**, policy written, needs owner |
| 11 | Live site sends no CSP, `X-Frame-Options`, `X-Content-Type-Options`; sends `X-Powered-By` | **Open** (TD-21) |

## 2. Lockfile root cause
`@emnapi/wasi-threads` was in the lockfile but not its siblings
`@emnapi/core` and `@emnapi/runtime`. Optional WebAssembly fallbacks
(`@img/sharp-wasm32`, tailwind's `oxide-wasm32-wasi`) depend on them, and a
lockfile generated on a platform that skips optional packages never recorded
them. `npm ci` validates the lockfile against `package.json` strictly and
aborted. Fix: `npm install --package-lock-only`. Result: 8 optional entries
added, nothing removed, **no existing package version changed**, 12 stale `peer`
flags dropped. A clean `npm ci` now succeeds (372 packages).

## 3. Database TLS (findings, from live read-only checks)
| Check | Before | After |
| --- | --- | --- |
| Website client | no `ssl` option, nothing verified | `ssl` with bundled Supabase root CA, `rejectUnauthorized: true` |
| Python workers | `prefer`: encrypted, unverified | `verify-full` with the CA in `configs/tls` |
| `verify-full` + system trust store | fails (Supabase CA is not a public root) | n/a, pinned CA used |
| Server accepts plaintext | **yes** (`disable` succeeded) | unchanged: server-side setting |

Proof that verification is real: through postgres.js the CA-pinned connection
read 20,396 molecules; the same connection without the CA failed with
`SELF_SIGNED_CERT_IN_CHAIN`. The CA is Supabase Root 2021 CA, valid to
2031-04-26, SHA-256 `80:70:25:AD:…:CA:FA` (full value in `configs/tls/README.md`).
Verification is never disabled; `DATABASE_SSL_CA` (website) and `PGSSLROOTCERT`
(workers) supply a different CA instead.

**Production rollout requirements (owner):**
1. Confirm the CA fingerprint against the Supabase dashboard (Database settings,
   SSL configuration).
2. Deploy to a Vercel **preview** first; the Vercel `DATABASE_URL` must carry no
   `sslmode` parameter. Check `/api/health` and run `npm run test:data`
   (`BASE_URL` set to the preview).
3. Promote to production. Roll back by redeploying the previous build.
4. Rebuild `amr-docking` and `amr-worker` images before their next use (they
   pick up `src/pgtls.py` and `configs/tls` automatically via `COPY`).
5. Optional hardening in the Supabase dashboard: "Enforce SSL on incoming
   connections". Do this only after step 3, since it rejects plaintext clients.

The change was not deployed; the live site still runs the previous build.

## 4. Credentials
- Rotation cannot be proven from here; treat as not rotated.
- Consumers: website (Vercel), docking workers, update worker, two ETL scripts;
  the Supabase secret key is used by docking upload and one local-only route.
  Full table and steps: `docs/infrastructure/CREDENTIAL_ROTATION_RUNBOOK.md`.
- Env files: `web/.env.local`, `docking.env`, `worker.env`,
  `VERCEL_DATABASE_URL.local.txt` are gitignored and untracked; none is in
  history (pattern scan clean); `.dockerignore` excludes `*.env`, `.env.*`.
- Frontend exposure: no client component reads a non-public variable; the query
  layer is `server-only`; the production build output contains no `sb_secret_`
  or database URL. Only the publishable key is public, by design.
- Nothing was rotated and no credential value was printed.

## 5. Least privilege
Audit and proposed roles (`amr_web_ro`, `amr_diag_ro`, `amr_docking_worker`,
`amr_update_worker`, owner kept off Vercel and images):
`docs/infrastructure/DATABASE_ACCESS_POLICY.md`. Not applied; no migration run.

## 6. Dependency audit
| Area | Finding | Action |
| --- | --- | --- |
| npm production | `next` critical/high/moderate (RCE in image optimisation and `use cache`, cache poisoning, SSRF), `sharp` high, `source-map-js` high | `next` and `eslint-config-next` 16.3.5 to 16.5.1 (same major); `npm audit fix` in range |
| npm dev | `cross-spawn` critical (Windows only), `minimatch`, `typescript-eslint`, `zod` | fixed by the same `audit fix` |
| Python | only `pillow` 12.3.0 | 13.0.0; floor `pillow>=13.0.0` in `pyproject.toml` and both worker requirements |
| Python hygiene | `pip check` clean after refreshing package metadata; `streamlit`, `plotly`, `py3Dmol` uninstalled from the venv | done |

60 npm packages changed version (all patch or minor; none a major upgrade); 13
optional entries added. Relevance: the site uses Next's image and caching
features lightly, but it is public and on Vercel, so patching was justified, not
optional. Not upgraded, on purpose (no advisory): eslint 10, `@types/node` 26,
postgres.js 4, React 19.3 (TD-23). `better-sqlite3` and `unrs-resolver` run
install scripts; `npm` suggests an allow-list, left as is.

## 7. Test reconciliation
Baseline for Task 001 was measured **excluding** `tests/test_dashboard.py`
(103 tests; Streamlit was not installable then), so it was not part of the 349.
Counted honestly, the cleanup removed 103 + 7 + 2 = 112 Python tests, all tied to
removed code:

| Removed | Guarded | Now covered by |
| --- | --- | --- |
| `TestPercentageSemantics`, `TestProbabilityNeverImpliesCertainty`, `TestNoFabricatedDiseaseScores`, `TestMedicineDiseaseExplorer` (mapping, colitis), `TestProductLanguageAlignment` (rules) | display rules in `app/` | `web/tests/science.test.mjs` (11) and the integrity suite (percentage gate, colitis, no efficacy language) |
| `TestOnlyTheActiveModelIsShown`, `TestDataLayerContract`, `TestPresentationAlignment` | one active model, counts from the database, deck alignment | integrity suite: one ACTIVE model per pathogen, four predictions per medicine, counts reconcile, overview and method page |
| `TestDockingCoverageIsStated` | docking states a denominator | **new** `web/tests/docking-status.test.mjs` (`npm run test:docking`) |
| `TestVisualSystem`, `TestIcons`, `TestBadges`, `TestPrimitives`, `TestCards`, `TestPageRegistry`, `TestSystemStatusDerivation`, `TestMissingEvidenceRendering`, `TestDataTableGuards` | Streamlit CSS, icons, widgets | none needed: code deleted |
| 2 notebook tests | Kaggle and Colab notebooks | none needed: files deleted |
| `TestTrainingMembershipIsDisclosed` (3), `TestExplorerEvidenceContract` ladder (partly) | a Streamlit feature the website does not have | **gap, not a lost test**: TD-22 |

No assertion was weakened. Assertions in remaining tests are unchanged except one
test whose input model is absent from the handover (`615c900`).

Added in this task: `tests/test_pgtls.py` (6), `docking-status.test.mjs` (5, one
of which skips by design when the docking gate is closed).

## 8. Verification results
| Check | Result |
| --- | --- |
| `npm ci` from the repaired lockfile (clean `node_modules`) | exit 0 |
| `tsc --noEmit`, ESLint, `next build` (Next 16.5.1, 23 routes) | all exit 0 |
| Science tests | 11 of 11 |
| Data-integrity suite (87), through verified TLS, on Next 16.5.1 | **87 of 87** |
| Docking-status tests | 4 passed, 1 skipped by design |
| Python suite | **348 passed, 11 skipped, 0 failed** (342 before this task + 6 new TLS tests) |
| `pip check`, `docker compose config -q` | clean, OK |
| Read-only DB checks | `batchdock status` over `verify-full`: queue unchanged (3,533 completed, 3,478 queued, 0 workers) |
| Live site smoke (GET only) | `/`, `/dashboard`, `/methods`, `/robots.txt`, `/api/health` 200 (20,396 rows); `/investigate` 307 redirect; `/docking`, `/api/docking/status` 404 (correctly hidden); HSTS present |

## 9. Files changed
Code: `web/src/lib/db/client.ts`, `web/src/lib/db/supabase-ca.ts`, `src/pgtls.py`,
`src/batchdock/queue.py`, `src/updater/store.py`, `web/package.json`,
`web/package-lock.json`, `pyproject.toml`, both `docker/*/requirements.txt`.
New: `configs/tls/`, `scripts/check_db_tls.py`, `tests/test_pgtls.py`,
`web/tests/docking-status.test.mjs`, `docking.env.example`. Updated templates:
`web/.env.example`. Docs: the three new documents, `SECURITY.md`,
`ROADMAP.md`, `PRD-006`, `TECHNICAL_DEBT_REGISTER.md`. Applied migrations were not
touched. Removed locally: the unused root `.env.local` (duplicate secrets; every
variable was identical in `web/.env.local`).

## 10. Remaining risks
1. Password probably not rotated (TD-01); the old zip still holds it.
2. Production still runs the old, unverified-TLS website build until deployed.
3. The server accepts plaintext connections; only clients are hardened.
4. Single superuser credential everywhere (TD-03).
5. No backups or restore drill (TD-06); no staging (TD-07).
6. Missing browser security headers (TD-21).
7. Verified TLS was proven from this machine; the Vercel runtime was not tested.

## 11. Needs owner approval
Deploying the website build; rotating the password and secret key; creating
database roles or running a migration; enabling "Enforce SSL" in Supabase;
adding security headers to production; releasing or requeuing any docking job.

## 12. Recommended next task
Preview deploy of this branch, then production deploy of the TLS build, then
password rotation using the runbook, immediately followed by creating
`amr_web_ro` and switching the website to it. After that: security headers (TD-21),
scheduled backups with a restore drill (TD-06). CI/CD stays deferred.
