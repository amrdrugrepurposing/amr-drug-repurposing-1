# Task 003F — client feedback, art direction and release readiness

**Branch:** `feat/client-feedback-003f` · **Baseline:** `236d2ba` (master, deployed)
**Date:** 2026-12-23 · **Status of production:** unchanged until this branch is merged.

This report covers the whole session: the client's six requested changes, the art-direction work
the owner asked for afterwards, the SEO and database work, and the verification behind each claim.
Every number here was produced by a command in this session; where something was not measured, it
says so.

---

## 1. The client's six changes

| # | Request | Status | Where |
| --- | --- | --- | --- |
| 01 | Research Explorer chapters become 01 Medicines, 02 Pathogens, 03 Investigational New Drug (IND), 04 Drug Combination; "Everything" removed | Done | `web/src/components/search/CommandSearch.tsx` |
| 02 | Future Vision removed from the public site | Done | route deleted; `/future` answers the branded 404 |
| 03 | Both public CSV download buttons removed | Done | `CandidateFlow`, dashboard |
| 04 | Approved medical use shown beside the medicine identity and structure | Done | `MedicineIntelligenceHeader`, `MedicalBackground` |
| 05 | Laboratory Measurements section removed from the dossier | Done | data, counts and backend kept |
| 06 | "What This Cannot Show" section removed | Done | the limits it carried were moved into the interpretation section and Methodology |

**IND and Drug Combination.** The repository holds no IND record and no combination record, so both
chapters show an honest unavailable state: what the term means, that this project holds no such
records, and that a screened medicine is not an investigational new drug. Nothing was invented, no
pairings were generated, and no regulatory status is implied.

**Dossier.** Sections now run A to F with no gap: A identity, approved use and structure; B
AI-predicted activity; C computational structural evidence; D understanding the results; E
registered studies; F evidence summary. `#limitations` and the other retired anchors map onto the
surviving content.

**CSV API — owner decision, still open.** The buttons are gone from the interface. The export
routes still answer to a direct request. Nobody asked for the API to be closed, so it was left as it
is and recorded here rather than changed quietly.

---

## 2. Art direction (owner-requested, after the six changes)

One motif carries the whole site: the capsule. One ink "dark room" for the method. Ochre for
actions, indigo for computation, clinical green for studies, teal only as a small laboratory marker.
Solid means documented; dashed means computational or unavailable.

- **Hero** — 1,761 capsules form one giant capsule, grouped by status, drawn on canvas.
- **"20K" numeral** (`HexNumeral.tsx`) — the figure is built from ~2,026 hexagons, one per ten
  structures, coloured by source. Hovering a source eases the others down instead of cutting.
- **Ask capsule** (`AskCapsule.tsx`) — the overview's search, and now the dashboard's too.
- **Research Explorer** — a floating sheet with an ink index, large field, example capsules,
  2 × 2 pathogen cards and a drawn preview.
- **Frames** — at ≥1024 px and ≥600 px tall each section is one window high, with scroll snapping
  above 1180 × 700.
- **Header** — one ink capsule afloat over the page, ochre search disc, a two-part capsule that
  glides to the page being pointed at.
- **Footer** — a card of ink; the two makers are set at signature size with white link pills; the
  project mark rises from the lower edge and its halves meet as the reader arrives.
- **404** — the zero of "404" is a capsule that opens and is empty, in the site's dashed language.
- **Methodology chapters** — a blister strip: filled for a chapter read, ink for the one being read,
  dashed for one still ahead, with a "2 / 6" counter and numbers-only on a phone.

---

## 3. SEO

| Item | Before | After |
| --- | --- | --- |
| Sitemap | none | `/sitemap.xml`, 1,769 URLs (4 pages, 4 pathogen views, 1,761 dossiers), no duplicates |
| Canonical links | none | every page; filter and sort variants name the plain page |
| Share card | none | `opengraph-image.png` (1200 × 630) with alt text, `summary_large_image` |
| Descriptions | one description for the whole site | one per page, written per medicine and per pathogen |
| robots.txt | no sitemap line | names the sitemap; API, `/docking` and query variants stay out, pathogen views allowed |
| Free-text and 404 | indexable | `noindex, follow` |
| Apple touch icon | none | `apple-icon.png` |

A new suite, `web/tests/seo.test.mjs`, holds this in place: it checks the sitemap against the live
library, that every page has its own title, description, canonical address and share image, that no
title or description promises a cure or effectiveness, and that searches and missing pages stay out
of the index.

---

## 4. Database and security

Read-only audit of production (no write was issued):

- **Role.** The site connects as `postgres`: `rolcreaterole`, `rolcreatedb` and `rolbypassrls` are
  all true. Every statement the site sends is a read.
  → `web/supabase/migrations/0007_read_only_site_role.sql` **proposes** a login role `amr_site`
  with `default_transaction_read_only`, select-only grants, its own row-level-security policies and
  `security_invoker` on the six views. **Not applied**: it needs a password set by the owner and a
  new `DATABASE_URL` on a preview deployment first. Applying it without those steps would take the
  site down.
- **Row-level security** is on for all 23 `amr` tables, one `select` policy each for `anon` and
  `authenticated`. The eight `docking` tables have RLS on and no policy, so the API roles cannot
  read them at all.
- **Read cache.** `READ_CACHE_SECONDS` 300 → 3600. Freshness still comes from the data version in
  the cache key, so a pipeline publish still invalidates immediately; the timer is only a backstop.
  This removes the hourly recomputation of aggregates that cost up to 1.3 s each.
- **Indexes.** Migration 0006 (applied 2026-12-15) is doing its work: `medicine_classes`
  29.7 M index scans, `dataset_members` 1.4 M, three sequential scans between them.
- **Unindexed foreign keys** (12, listed in the technical-debt register) remain; none is on a path
  the site reads.
- `npm audit --omit=dev`: 0 vulnerabilities.

---

## 5. Bugs found and fixed in this session

| Bug | Cause | Fix |
| --- | --- | --- |
| Overview overflowed by 308 px while shrinking | hero canvas width set a frame late | width set inside the ResizeObserver |
| Explorer overflow test failed intermittently | resize during React's streaming reveal | the test waits for a settled page; assertions unchanged |
| 20 K numeral overlapped the ChEMBL text | numeral sized against the viewport | sized by its own column (container query) |
| Hover on the 20 K jumped | state cut between frames | eased values, 110 ms time constant |
| Overview scroll stuttered | hexagons redrawn per frame (34 ms at 4× CPU) | pre-drawn sprites, 10 ms |
| Dashboard had no way to search after the duplicate was removed | removed with the duplicate | the ask capsule is back at the top of the dashboard |
| Chapter nav styles never applied | the rules live in `globals.css`, not `story.css` | styles added where the component is styled |
| Duplicate `AskCapsule` import broke the build | two import lines | one import |
| Methodology scroll-spy ran layout on every scroll | `scroll` listener measuring rectangles | IntersectionObserver reading the browser's own rectangles |

---

## 6. Files

**Created:** `web/src/components/story/HexNumeral.tsx`, `web/src/components/search/AskCapsule.tsx`,
`web/src/lib/site.ts`, `web/src/app/sitemap.ts`, `web/src/app/opengraph-image.png` (+ `.alt.txt`),
`web/src/app/apple-icon.png`, `web/tests/seo.test.mjs`,
`web/supabase/migrations/0007_read_only_site_role.sql`, `docs/reports/visual/task-003f/`.

**Deleted:** `web/src/app/future/` (public route; the page's source is kept in
`docs/history/future-vision-page/`), the five unused Next.js starter SVGs in `web/public/`.

**Changed (main):** `page.tsx` (overview), `dashboard/page.tsx`, `methodology/page.tsx`,
`investigate/page.tsx`, `investigate/[moleculeId]/page.tsx`, `not-found.tsx`, `error.tsx`,
`layout.tsx`, `robots.ts`, `story.css`, `globals.css`, `Header.tsx`, `Footer.tsx`,
`MobileMenu.tsx`, `CommandSearch.tsx`, `GlassNav.tsx`, `LibraryField.tsx`, `CandidateFlow.tsx`,
`MicrobeBench.tsx`, `Pipeline.tsx`, `Training.tsx`, `investigate/index.tsx`, `StudyTimeline.tsx`,
`lib/db/client.ts`, `lib/format.ts`, `lib/links.ts`, `tests/data-integrity.test.mjs`,
`tests/explorer.test.mjs`.

---

## 7. Scientific integrity

No model was retrained, no prediction recomputed, no scientific dataset changed, no production row
written. The four production artifacts were verified against `src/updater/model_manifest.json`
(SHA-256, all four match) and re-scoring them reproduced **24 of 24** stored test metrics within
1e-6 (`docs/reports/experiments/baseline_snapshot.json`, recorded 2026-12-22). The only differences
from the stored run are the operating-system build string and one ROC-AUC at the fifteenth decimal.

Active models, unchanged: RF-mrsa-v4, RF-ecoli-v4, RF-kpneumoniae-v5, RF-mtb-v5. The four
experimental calibrated candidates remain **not promoted**, for the reasons in
`MODEL_PROMOTION_PROPOSAL.md` — chiefly that a calibration fitted on ChEMBL literature does not
transfer to the approved-medicine population.

The site's own rules are unchanged and still enforced: `formatProbability`, `assertHonestLabel`,
`matchModelledPathogen`, the four modelled bacteria, and the separation of "no evidence found",
"not yet checked" and "no effect". No test was weakened to make the suite pass.

---

## 8. Verification — all of it, on the final build

Production build (`next build`, Turbopack), served at `http://127.0.0.1:3300`, `AMR_DOCKING_OPS=0`.

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | 0 errors |
| ESLint (`src` and `tests`) | 0 problems |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Explorer (browser) | 15 passed, 0 failed |
| Website data integrity | 116 passed, 0 failed |
| Science rules | 11 passed, 0 failed |
| Interpretation | 36 passed, 0 failed |
| Medicine-primary equivalence | 3 passed, 0 failed |
| Docking status | 1 passed, 4 skipped (ops gated off, as in production) |
| SEO (new) | 4 passed, 0 failed |
| Python suite (`pytest tests/`) | 348 passed, 11 skipped, 339 s |
| Layout sweep: 8 pages × 12 widths (1920 → 320) | 96 checks, 0 horizontal overflow, 0 console or page errors |

**Performance**, Chrome with a 4× CPU throttle, scroll of the whole page measured frame by frame:

| Page | LCP | CLS | p50 frame | p95 frame | Frames over 33 ms |
| --- | --- | --- | --- | --- | --- |
| Overview | 2.82 s | 0 | 4.2 ms | 20.9 ms | 18 of 847 |
| Dashboard | 1.67 s | 0 | 4.2 ms | 4.3 ms | 0 of 1,404 |
| Credits | 2.80 s | 0 | 4.2 ms | 8.5 ms | 2 of 1,148 |
| Methodology | 0.74 s | 0 | 4.2 ms | 16.7 ms | 6 of 823 |
| Pathogen view | 1.81 s | 0 | 4.2 ms | 4.3 ms | 9 of 1,300 |

Overview scroll, before and after the canvas work, same throttle: p95 41.7 → 20.9 ms, slow frames
26 → 18. Cumulative layout shift is 0 everywhere. A throttled LCP of 2.8 s corresponds to roughly
0.7 s unthrottled; it was not measured unthrottled.

**Not measured in this session:** Lighthouse, real-device testing, browsers other than Chrome, and
the methodology page's remaining 217 ms frame during the first scroll.

Visual evidence: `docs/reports/visual/task-003f/after/` (8 pages at 1366 and 390, full page) and
`before/`.

---

## 9. What is still open

**Owner decisions**

1. **CSV API access.** The buttons are gone; `/api/export/*` still answers. Close it, leave it, or
   put it behind a token?
2. **Read-only database role** (`0007`). Apply it, set a password, and move `DATABASE_URL` on a
   preview deployment before production?
3. **IND and Drug Combination.** Both need a data source before they can hold anything. What
   records should they read?
4. **Experimental calibrated models.** Still awaiting the independent review that
   `MODEL_PROMOTION_PROPOSAL.md` asks for.

**Known limits, unchanged and still stated on the site**

- Resistance-phenotype coverage is 7.2% overall and 0.0% for E. coli: the models predict activity
  against the species, not the resistant phenotype.
- Validation is internal. A scaffold hold-out of the same literature is not external validation.
- Scores are model scores, not clinical probabilities, and not evidence of treatment.
- ClinicalTrials.gov coverage is complete (1,761 of 1,761 queried, 212 returned nothing — which is
  "no evidence found", not "no effect").

**Technical debt**

- No Content-Security-Policy nonce: `script-src` still carries `'unsafe-inline'` because Next.js
  serves inline bootstrap scripts.
- 12 unindexed foreign keys, none on a page path.
- `/api/lab-records` has no caller in the interface since change 05.
- `models/experimental/` artifacts are kept but unused.

---

## 10. Addendum, 2026-12-23 — after the merge

**Investigate page.** The pathogen opening drew the organism cell past the panel's top edge, where
the panel's own overflow sliced the ring flat and left the ochre marker floating loose. The cell is
now whole, inside the panel beside the title and clear of the funnel bar, sized by the window
(`min(24vw, 32svh, 280px)`); on a phone it sits quietly behind the breadcrumb at half opacity.

**Browse the candidates.** Its two filters were native `<select>` elements, so choosing a range
opened an operating-system menu. They now use `FilterSelect`, the select this site already draws
for the dossier's evidence filters: ink trigger, paper panel, ochre marker on the chosen row, the
same keyboard behaviour, and the same query string on submit. The five selects on the gated
`/docking` operator page were left alone — it is internal and feature-gated.

Verified: tsc and eslint clean; explorer 15, data-integrity 116, SEO 4, all passing; 96 layout
checks across 8 pages × 12 widths with no overflow. Commit `31914c3`, pushed to master.

**Migration 0007 — applied.** Run against production on 2026-12-23 at the owner's instruction,
step 1 only:

- role `amr_site` created — `login`, no superuser, no createdb, no createrole, **no bypassrls**,
  and `default_transaction_read_only = on`;
- 36 `SELECT` grants across `amr` and `docking`, plus default privileges for future tables;
- 30 `amr_site_read` row-level-security policies, one per table, select-only;
- `security_invoker = on` confirmed on all six `amr.v_*` views.

No password was set, so **nobody can connect as `amr_site` yet** and the site still uses its
present credential. No row of data changed. Checked before applying: no docking worker running
(0 active backends), so the brief table locks were free. Checked after: 116 data-integrity tests
pass and `/`, `/dashboard`, `/investigate?pathogen=mrsa` and `/api/health` all answer 200 in
production.

Remaining, and the owner's to do: set the password in the Supabase SQL editor
(`alter role amr_site with password '…'`), put the new connection string in Vercel as
`DATABASE_URL` on a **preview** deployment, check it there, then promote to production. Keep the
present credential for the pipeline, the update worker and the local docking operator actions,
which do write.
