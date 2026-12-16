# AMR Intelligence 2.0 — release readiness report

**Date:** 2026-12-16 (Task 003C)
**Branch:** `feat/amr-intelligence-v2-finalization`, local commits on top of `ba2c719`
**Not done in this task:** no push, no merge, no deployment, no database write, no migration,
no model change, no docking, no cloud provisioning, no CI/CD.

Every result below was produced in this task unless it is marked otherwise.

---

## 1. Executive summary

The software is release-ready as a **research prototype**. A clean `npm ci`, type check, lint and a
Next.js production build all pass; the production server serves every route; every maintained
regression suite passes against that production build; the four production models match their
checksums; the layout has no horizontal overflow at any of the five widths on ten pages and states.

Two corrections to the brief, found by inspection before any change:

1. **The brief's starting state was out of date.** It describes uncommitted work on
   `feat/amr-intelligence-v2-finalization` at `e3dcd36`. In fact that work had already been committed
   (`e114ffc`, `ba2c719`), merged to `master` (`ad0c83a`) and pushed on 2026-12-15. The working tree
   was clean. Task 003C's changes are new local commits on the finalization branch.
2. **Migration 0006 is applied, not proposed.** The brief asks for it to be documented as "proposed
   and not applied". A read-only check shows `amr.medicine_primary` and all six indexes exist in
   production, and the site reads the view. Documenting it as unapplied would be false, so the
   documentation now says it is applied, with the refresh, stale-data, access-control and rollback
   requirements that follow (`DATABASE_OPTIMIZATION_REPORT.md` §8). Nothing was applied or reverted.

Release blockers for an **institutional** release remain (section 13); none blocks the research
prototype that is already live.

## 2. Current architecture

- **Website:** Next.js 16.5.1 (App Router, React 19.2.8) in `web/`, deployed by Vercel from `master`.
  Reads Supabase Postgres over verified TLS (pinned CA), or the research SQLite file locally.
- **Data:** Supabase Postgres, schemas `amr` (medicines, predictions, studies, indications,
  `medicine_primary` materialized view) and `docking` (batch queue and results).
- **Models:** four random-forest classifiers, one per pathogen, scores precomputed and stored;
  artifacts in `models/`, checksums in `src/updater/model_manifest.json`.
- **Workers:** update worker and batch-docking workers, Docker only, none running.
- Map of every file: `docs/architecture/CODEBASE_MAP.md`.

## 3. Changes made in Task 003C

| Area | Change | Files |
| --- | --- | --- |
| Dashboard funnel | Piece labels moved to one position at every width (they were clipped at the card edge on desktop); tilt of the broken-off pieces reduced from 4° to 1.5°; each label carries a swatch of its piece | `web/src/components/story/CandidateFlow.tsx`, `web/src/app/story.css` |
| Registered-studies table | Registry id, start date and the evidence tag share one line; rows one line shorter and less padded; full record unchanged | `web/src/components/investigate/index.tsx` |
| 360px overflow (every page) | Footer credit pills overflowed by 11px; spacing reduced below `sm` | `web/src/components/shell/Footer.tsx` |
| 360px overflow (dashboard) | Pathogen tile header overflowed by 12px in the two-column bento; icon stacks above the name below `sm` | `web/src/app/dashboard/page.tsx` |
| Wording | "None are recall" replaced by "None was in a model's training data" in the dossier summary | `web/src/lib/evidenceSummary.ts` |
| Future Vision | Website stage summary no longer says the dossier is being finished; status stays "in development" | `web/src/lib/future.ts` |
| Migration 0006 comments | Header says applied; rollback order corrected (revert the code and deploy before dropping the view) | `web/supabase/migrations/0006_amr_query_performance.sql` (comments only; SQL unchanged) |
| Documentation | PRD-001 to 012 status lines, roadmap, database report §8, this report, Task 003B handoff | `docs/` |

## 4. Production build results

Run in `web/` with no dev server running (none was listening on 3000, 3222 or 3300).

| Command | Exit | Result |
| --- | --- | --- |
| `npm ci` | 0 | 375 packages added; lockfile unchanged (verified with `git diff`) |
| `npm audit --omit=dev` | 0 | 0 vulnerabilities in production dependencies |
| `npm audit` | 1 | 1 moderate, dev-only: `semver` ReDoS (GHSA-rfgr-cjwv-66j6) (6.3.1 and 7.8.5) pulled in by `eslint-config-next` plugins. Not fixed: dev tooling only, and the brief keeps the lockfile unless a genuine correction is required |
| `npx tsc --noEmit` | 0 | clean |
| `npm run lint` | 0 | clean |
| `npm run build` | 0 | 25 routes; run three times (before and after each UI change), all clean |
| `npx next start -p 3300` | — | served all routes below |

npm 11 did not run `better-sqlite3`'s install script under `npm ci` (its `allowScripts` policy). It is
a devDependency used only for local SQLite mode; the Postgres-backed site and the build are
unaffected. Run `npm rebuild better-sqlite3` before using `AMR_DATA_SOURCE=sqlite`.

HTTP smoke checks against the production server (status, warm time):

| Route | Status |
| --- | --- |
| `/`, `/dashboard`, `/investigate`, `/investigate?pathogen=mrsa`, `/methodology`, `/future`, `/docking` | 200 |
| `/investigate/CHEMBL25` (medicine dossier) | 200 |
| `/api/health` | 200, `{"ok":true,"dataSource":"supabase",…}` |
| `/api/search?q=aspirin`, `/api/conditions`, `/robots.txt` | 200 |
| `/does-not-exist` | 404 |
| `/investigate/NOPE999`, `/models/RF-unknown-v9` | not-found page (streamed: HTTP 200 with Next's 404 fallback, because the route has a loading boundary) |
| `/investigate?pathogen=fakebug` | redirect to `/` |

## 5. Final test results

All web suites ran against the **production** server (`BASE_URL=http://127.0.0.1:3300`).

| Suite | Result |
| --- | --- |
| `node --test tests/science.test.mjs` (science-rule presentation) | 11 pass, 0 fail |
| `node --test tests/interpretation.test.mjs` | 39 pass, 0 fail (re-run after the Future Vision edit: 39/39) |
| `node --test tests/medicine-primary.test.mjs` (query equivalence, read-only) | 3 pass, 0 fail |
| `node --test tests/docking-status.test.mjs` | 4 pass, 1 skipped, 0 fail |
| `node --test tests/data-integrity.test.mjs` | 87 pass, 0 fail |
| Python `pytest tests/ -o addopts=""` | 348 passed, 11 skipped, 0 failed (352.7 s), exit 0; same counts as 003B |
| Production model checksums vs `src/updater/model_manifest.json` | 4 of 4 match (sha256 below) |
| `scripts/check_db_tls.py` (non-mutating) | verify-full with pinned CA: OK. System trust store: fails, as designed (Supabase's CA is not in it). Server still accepts plaintext: known open item |

No assertion was changed in this task.

Model checksums (sha256): `RF-ecoli-v4` `921ec3ce…f528`, `RF-kpneumoniae-v5` `7a0f358c…3917`,
`RF-mrsa-v4` `043e8f88…bc27bc`, `RF-mtb-v5` `2c955921…864c`.

A first data-integrity run reported 77 failures. Cause: the variable that points the suite at the
production server was not set, so it targeted the default port 3222 where nothing was running.
Re-run with `BASE_URL` set: 87/87.

## 6. Empty, unknown and error states

Checked in the production build with real records and an isolated failing server. **No record was
inserted, edited or fabricated.**

| Case | How it was produced | What the site shows |
| --- | --- | --- |
| No registered studies, no lab records, no approved indication | A real medicine with none of the three (Ethylestrenol, `AOXRBFRFYPMWLR-XGXHKTLJSA-N`; 215 medicines have no study, 1,604 no lab record, 244 no indication) | Section B: "Laboratory records … NONE FOUND", "Registered studies: The registry was searched and no registered study names this medicine … NONE FOUND", "Independent validation: None" — each labelled as "none found", not as "no effect" |
| No docking record | Not produced: the medicine used above has docking scores, and no medicine without one was opened in the browser | **Not verified** in this task |
| Missing chemical structure | No live medicine lacks a structure (0 of 1,761); `/api/structure/NOT-A-REAL-KEY` is covered by the data-integrity suite | Covered by test, not visually |
| Missing model metadata | `/models/RF-unknown-v9` | Not-found page: "Either the address is wrong, or the … model … is not in this database. That is a statement about this site's records, not about the medicine" |
| Unknown medicine | `/investigate/NOPE999` | Same not-found page |
| Empty search | `/investigate?pathogen=mrsa&name=zzzzqq` | Empty list with its explanation; layout clean at all widths |
| Unsupported organism | `/investigate?pathogen=fakebug` | Redirects to the overview; no probability shown for an unmodelled organism |
| Database connection error | A second production server on port 3301 with `DATABASE_URL` pointing at a closed local port | Pages: "The data behind this page is not reachable right now … This is a failure to reach the evidence. It is not a statement that there is no evidence." `/api/health` 503 with a diagnostic hint; `/api/search` 503 `{"error":"search unavailable"}` |

Screenshots: `docs/reports/visual/final/state-*.png`.

## 7. Responsive verification

Ten pages and states (`home`, `dashboard`, `investigate`, `dossier`, `methodology`, `future`,
`docking`, `empty_search`, `unknown_medicine`, `not_found`) at 1440, 1024, 820, 400 and 360px,
measured with Playwright as `scrollWidth − clientWidth`:

- **Before fixes:** 0px everywhere except **360px**, where every page overflowed by 11px (footer)
  and the dashboard by 12px (pathogen tiles).
- **After fixes:** **0px on all 50 combinations.**
- The section navigation on `/methodology` and `/future` scrolls horizontally inside its own
  container at narrow widths, by design; the page itself does not overflow.

## 8. Accessibility findings

Automated and keyboard checks on the production build. This is **not a complete accessibility
audit**: no screen reader was available in this environment (no NVDA, JAWS or VoiceOver run), and no
manual review by an assistive-technology user was done.

| Check | Result |
| --- | --- |
| Exactly one `h1`, no skipped heading levels | pass on all ten pages and states, at every width |
| Links and buttons without an accessible name | none |
| Images without `alt` | none |
| Keyboard: first tab stops on the overview | Skip link, logo, then the navigation in order |
| Focus indicator | 2px solid outline on every element reached |
| Reduced motion (`prefers-reduced-motion: reduce`) | 0 running animations on the dashboard |
| Colour contrast | `--color-faint` was fixed in 003B (4.69:1 on paper). Not re-measured element by element in this task |
| Text under 10px | Decorative arrow glyphs (`aria-hidden`) at 9px on the overview; SVG diagram labels at 8–9.5px on `/methodology` and `/future`. The SVGs scale with their container, so the rendered size varies. **Open finding:** raise the diagram label size or give each diagram a text alternative that carries the labels |
| Screen reader | **Not verified** (environment limitation) |
| Touch targets | Footer credit links are 32px tall (`h-8`), below the 44px guidance; other targets not measured; **open finding** |

## 9. Final screenshots

`docs/reports/visual/final/`: 50 viewport screenshots named `<page>-<width>.png` (ten pages and
states × five widths), plus six `state-*.png` captures of the empty, unknown and database-error
states. All taken from the production build on 2026-12-16.

## 10. PRD verification

PRD-001 to PRD-012 were read and each status line was reconciled with the code and with the roadmap.

| PRD | Area | Status after reconciliation |
| --- | --- | --- |
| 001 | Oracle Cloud infrastructure | Planned (planning only); roadmap priority 2 |
| 002 | Worker management | Planned; read-only `/docking` and `/api/docking/*` implemented; priority 4 |
| 003 | Standalone desktop software (AMR Studio) | Planned, no framework chosen; priority 3 |
| 004 | Administration and observability | Planned; `/api/health` implemented; priority 4 |
| 005 | Website improvements | Partly implemented; SEO, search relevance and export pagination open |
| 006 | Security and reliability | In progress; owner actions open; CI/CD deferred (priority 7) |
| 007 | Model governance | Findings documented; gates proposed, not adopted; candidates review-required |
| 008 | Explainable research intelligence | Implemented (interpretation layer); per-prediction explanation not implemented and not claimed |
| 009 | Premium product experience | Implemented |
| 010 | Future Vision | Page implemented; everything it describes beyond the website unbuilt |
| 011 | Future computing infrastructure (GPU docking) | Planning only; priority 6 |
| 012 | Model lifecycle management | Rules written, not adopted as a gate; priority 6 |

Conflicts found and resolved: PRD-006 listed CI as step 1 of its order, against the deferral
decision; it now says CI is deferred. PRD-007 to 010 still said "not deployed" on a branch that has
since been merged. No PRD now claims a capability the code does not have.

## 11. Database performance findings

From `DATABASE_OPTIMIZATION_REPORT.md` (measured 2026-12-15, kept as written): the one-row-per-
medicine window query dominated every candidate query, **89.6 ms measured against 7.3 ms** over a
stored relation (planner cost 3,879 against 408); name search with a leading wildcard 23 ms.
Equivalence: identical sets (1,761 rows, one per medicine).

Migration 0006 is **applied**; verified read-only in this task (§8 of that report): view populated
with 1,761 rows, six indexes present, equivalence test 3/3. Documented there: refresh requirement,
SQLite parity, access control (`anon` can read the view; content already public; include in the role
review), stale-data risk, failure recovery, rollback order and migration sequencing.

## 12. Remaining security risks

From Task 002, all still open and all needing the owner:

- Database password and Supabase secret key cannot be proven rotated (runbook ready).
- Least-privilege roles not applied; the site connects with a broad role.
- The database still accepts plaintext connections ("Enforce SSL" off); the clients insist on TLS.
- No security headers (TD-21).
- No backups or restore drill (TD-06).
- One dev-only moderate advisory (`semver`), production dependencies clean.

## 13. Known scientific limitations

Unchanged by this task:

- Every number shown is a **model score**, not a clinical probability. The forests are not
  probability-calibrated (ECE 0.058 to 0.183); calibration work is exploratory and on literature
  compounds, and does not transfer to approved medicines.
- Validation is internal only; no external, prospective or laboratory validation.
- Resistance-phenotype coverage 7.2% overall, 0.0% for E. coli: the models describe species.
- No per-prediction explanation is stored, and the site says so.
- Conflicting literature measurements are reported, not resolved.
- Docking scores are computed estimates; −7.0 kcal/mol is this project's screening mark. The batch
  docking run is paused with queued jobs and no workers.

## 14. Deferred capabilities

CI/CD and release engineering; Oracle Cloud provisioning; AMR Studio; admin console, alerting and
audit log; institutional features; GPU docking; model promotion of the experimental candidates;
retraining; per-prediction explanation.

## 15. Release blockers

| For | Blocker |
| --- | --- |
| Pushing Task 003C | Owner authorisation (not given in the brief) |
| Institutional release | Credential rotation, least-privilege roles, Enforce SSL, security headers, backups and restore drill; screen-reader verification; touch-target sizes |
| Any model change | Independent scientific review under PRD-012 |

The research prototype has no new blocker from this task.

## 16. Git

- Base: `ba2c719` (= content of `master` `ad0c83a`).
- Task 003C commits, local only on `feat/amr-intelligence-v2-finalization`: website finalization;
  accessibility and responsive fixes; database documentation; PRDs, roadmap and release
  documentation; final screenshots. `git log ba2c719..HEAD` lists them.
- Not pushed, not merged, not deployed.

## 17. Recommended next task

**Task 004 — Database performance and reliability** (roadmap priority 1): backups and a restore
drill, a refresh check for `amr.medicine_primary` after every load, CSV export pagination, and the
least-privilege role review including the materialized view. Owner actions (rotation, Enforce SSL)
can run alongside it.

---

## Task 003D update — 2026-12-16

The final product-quality pass is complete and merged. Full detail in
`TASK_003D_PRODUCT_QUALITY_REPORT.md`; verified results in
`FINAL_REGRESSION_REPORT.md`.

Verified on this date, against the production build:

| Check | Result |
| --- | --- |
| TypeScript, ESLint, production build | Pass |
| Website suites | 88 / 4 / 39 / 3 / 11 pass, 0 fail, 1 skip |
| HTTP smoke tests, nine routes | All as expected, 404 included |
| Security headers | Six present, verified live |
| Horizontal overflow | None at the tested widths |

Changed since the Task 003C report: the radius scale replaced the legacy 2px
token site-wide; search moved into the header as the Research Explorer; the
medicine dossier was reordered, relettered and de-duplicated, and its candidate
block now lists related medicines; security response headers were added; the
loading, 404 and error states carry the mark.

Still open before release, unchanged by this task and listed in
`SECURITY_AUDIT_REPORT.md`: credential rotation, a restricted database role,
Supabase "Enforce SSL", a rehearsed restore, and a Content-Security-Policy
issued with a per-request nonce from middleware. All five are owner-controlled
infrastructure actions.

Not re-run in this session, and therefore not re-asserted here: the Python
suite, the model checksums and a clean `npm ci`. No Python file, model file or
dependency was changed.

---

## Task 003E update — 2026-12-16

Full record: `docs/reports/TASK_003E_FINAL_CRAFTSMANSHIP_REPORT.md`.

### The production `/docking` 404 is intentional

- **Observed:** `https://amr-drug-repurposing.vercel.app/docking` and
  `/api/docking/status` return HTTP 404 with a plain-text body; `/` and
  `/api/health` return 200.
- **Cause:** `web/src/proxy.ts` matches `/docking`, `/docking/:path*` and
  `/api/docking/:path*` and answers 404 unless `AMR_DOCKING_OPS=1`
  (`web/src/lib/dockingOps.ts`). Docking operations were made local-only on
  purpose in `2dc08b9` (2026-10-03). The header link and the dossier's job
  links are hidden in the same condition, so no public page links there.
- **Changed in 003E:** a gated page now shows the site's branded not-found
  page (still HTTP 404, `Cache-Control: no-store`); the API keeps its plain
  404. Verified on a production build with ops off (:3301) and on (:3300).
- **Owner action:** none, unless the owner wants public read-only docking
  pages, which is not recommended while the queue and operator actions live
  there.

### Other release-relevant changes

- React hydration error #418 on every dossier with a queued docking target
  (live in production today) is fixed, with a regression test (D-016).
- A baseline Content-Security-Policy is added (S-004). It does not stop
  inline script; the nonce policy stays an owner decision.
- New public page `/credits` ("Behind the Research"), linked from the header,
  the footer, the Research Explorer and the methodology page.

### Blockers

Unchanged from §15. Task 003E adds none. Pushing it needs the owner's
authorisation.
