# Bug fix register — Task 003D

Confirmed defects found during the Task 003D product-quality pass, with the
correction and how it was verified. Speculative concerns are not listed here;
outstanding work is in `TECHNICAL_DEBT_REGISTER.md`.

Severity: **P0** critical security, data integrity or application failure ·
**P1** major functional or reliability defect · **P2** meaningful
accessibility, usability, performance or design defect · **P3** polish.

---

## D-001 · P2 · Legacy 2px corners across every route

- **Where:** `web/src/app/globals.css`, every component using `rounded-card`.
- **Reproduction:** Open any page; cards, dialogs and inputs are square while
  the pills and buttons beside them are capsules.
- **Root cause:** A single legacy token, `--radius-card: 2px`, inherited from
  the pre-2.0 design.
- **Fix:** A four-step radius scale — `--radius-tag` 6px, `--radius-control`
  10px, `--radius-card` 16px, `--radius-feature` 20px — applied through the
  existing utilities. Chart axes, bars and table cells deliberately stay
  square.
- **Verification:** Visual sweep of all twelve routes; the only remaining
  square corners are the intentional ones listed in `DESIGN_SYSTEM.md`.

## D-002 · P2 · Horizontal overflow at 320px on every route

- **Where:** `web/src/components/shell/Footer.tsx`.
- **Reproduction:** Load any page at a 320px viewport;
  `document.documentElement.scrollWidth` exceeds `clientWidth` by 27px.
- **Root cause:** The footer's credit links were a fixed-width row that could
  not wrap below 360px.
- **Fix:** Credit and explore links were raised to 44px targets, their padding
  reduced, and their labels wrapped in `max-[359px]:sr-only` so that below
  360px the icon shows and the accessible name is kept.
- **Verification:** Re-measured at 320, 360, 390, 820 and 1672px: zero
  overflow. No `overflow: hidden` was used.

## D-003 · P1 · `/docking/[jobId]` overflowed at six widths

- **Where:** `web/src/app/docking/[jobId]/page.tsx`.
- **Reproduction:** Open a docking job at 1440, 1280, 1024, 768, 430, 400, 360
  or 320px; the page scrolls sideways.
- **Root cause:** Long monospace identifiers in a fixed-width grid column,
  with no `min-width: 0` on the flex and grid children, so the column could
  not shrink.
- **Fix:** `min-w-0` on the panel and its children,
  `[overflow-wrap:anywhere]` on the identifier values, and a responsive
  `sm:grid-cols-[170px_minmax(0,1fr)]`.
- **Verification:** Zero overflow at all ten tested widths.

## D-004 · P2 · Diagram labels below the legible floor

- **Where:** `web/src/components/future/diagrams.tsx`,
  `web/src/app/methodology/page.tsx`.
- **Reproduction:** Read the architecture and method diagrams; labels measured
  8–9.5px.
- **Root cause:** Desktop diagrams scaled down rather than laid out for the
  width.
- **Fix:** Label sizes raised to a 9.5px floor, the transition rail removed,
  and the diagram containers given the standard radius.
- **Verification:** Measured in the browser at 1440, 820 and 390px.

## D-005 · P2 · Footer touch targets at 32px

- **Where:** `web/src/components/shell/Footer.tsx`.
- **Root cause:** `h-8` credit links and `min-h-9` explore links.
- **Fix:** `h-11 min-w-11` and `min-h-11` respectively.
- **Verification:** Measured bounding boxes in the browser; every footer
  control is at least 44px in both directions.

## D-006 · P1 · Search was reachable only from `/investigate`

- **Where:** `web/src/components/shell/Header.tsx`.
- **Reproduction:** From the dashboard or a dossier there was no way to search
  without navigating to `/investigate` first.
- **Root cause:** The search component was mounted inside one page rather than
  in the shell.
- **Fix:** The Research Explorer is mounted once in the header, so its trigger
  is on every route. `InvestigateSearch` was deleted after confirming it had
  no other caller.
- **Verification:** Trigger present and functional on all twelve routes;
  Escape returns focus to the trigger.

## D-007 · P1 · Unbounded `q` parameter on two API routes

- **Where:** `web/src/app/api/search/route.ts`,
  `web/src/app/api/conditions/route.ts`.
- **Reproduction:** Request either route with a very long `q`.
- **Root cause:** The query string was passed to the database with no length
  bound. The queries are parameterised, so this was a cost and
  denial-of-service concern rather than an injection one.
- **Fix:** `q` is capped at 80 characters, matching the client's own limit.
- **Verification:** Both routes answer 200 with a truncated term; the website
  tests still pass.

## D-008 · P2 · Dossier repeated the same statements in four places

- **Where:** `web/src/components/evidence/*`.
- **Reproduction:** Read a medicine dossier end to end; the "what this cannot
  establish" list appeared in the interpretation section, in the limitations
  section and again in the summary, and the docking method text was repeated
  on every docking card.
- **Root cause:** Sections grew independently.
- **Fix:** The can/cannot pair lives once in `PredictionInterpretation`; the
  duplicated card was removed from `ResearchLimitations`; the docking method
  text was absorbed into `DockingExplainer` and removed from each card.
- **Verification:** Section heights at 1440px fell from 1759 to 1015
  (interpretation), 2636 to 198 (studies, now folded), 608 to 367
  (limitations), with no sentence lost — each statement still appears once.

## D-009 · P2 · "Other medicines" listed the whole pathogen population

- **Where:** `web/src/app/investigate/[moleculeId]/page.tsx`,
  `web/src/lib/queries/repurposing.ts`.
- **Reproduction:** Open any dossier; the block below the results listed every
  candidate for the pathogen, which is not a list of alternatives to the
  medicine being read.
- **Root cause:** The block reused the pathogen's candidate query unchanged.
- **Fix:** A `shareClassWith` option filters candidates to those sharing the
  medicine's WHO ATC level-3 therapeutic subgroup — a recorded
  classification, stated on the page as such and explicitly not a computed
  similarity. A `cs=all` link restores the full list, and a medicine with no
  ATC code falls back to every candidate with a line saying why.
- **Verification:** A new test derives the expected set from the database and
  asserts every listed medicine is in it, and that `cs=all` widens the list.

## D-010 · P2 · Blue dashes read as stray dots on the candidates card

- **Where:** `web/src/components/investigate/index.tsx`.
- **Reproduction:** Look at the top-left corner of any computational block.
- **Root cause:** The dashed indigo rule was `w-24`, so it ended abruptly a
  quarter of the way across the card.
- **Fix:** `w-full rounded-t-[inherit] opacity-70`, so it reads as the card's
  top edge.
- **Verification:** Visual check at three widths.

## D-011 · P2 · Section letters did not follow page order

- **Where:** `web/src/app/investigate/[moleculeId]/page.tsx`.
- **Reproduction:** The page ran C, D, B, E…: a citation such as "see section
  F" pointed at the wrong block.
- **Root cause:** Sections were reordered without relabelling.
- **Fix:** Letters now follow the page: B predictions, C docking, D meaning,
  E approved use, F laboratory, G studies, H cannot show, I summary.
- **Verification:** The ordering test in `data-integrity.test.mjs` was updated
  to the new order and asserts the markers appear in sequence.

## D-012 · P1 · Evidence summary rendered mid-page, not last

- **Where:** `web/src/app/investigate/[moleculeId]/page.tsx`.
- **Reproduction:** The summary appeared immediately after the candidates
  block, before the documented evidence it summarises.
- **Root cause:** It was nested inside the computational block's wrapper.
- **Fix:** Moved to the end of the dossier.
- **Verification:** Caught by the ordering test above, which failed until the
  block was moved.

## D-013 · P2 · Missing hover states on several controls

- **Where:** the search trigger, the explorer's close button, the fold
  summaries, the filter select, the dossier chips.
- **Root cause:** Controls added across several iterations never received the
  site's ink-fill hover.
- **Fix:** One block in `story.css` gives every button-shaped control the same
  hover.
- **Verification:** Hovered each control in the browser at 1440px.

## D-014 · P3 · Pages had no distinct document titles

- **Where:** `web/src/app/docking/page.tsx`, `dashboard`, `investigate`,
  `docking/[jobId]`, `investigate/[moleculeId]`.
- **Fix:** Explicit metadata per route; a dossier's tab now names its
  medicine.
- **Verification:** `curl` of each route shows the expected `<title>`.

## D-015 · P2 · No branded loading or not-found state

- **Where:** `web/src/app/loading.tsx` (new), `not-found.tsx`, `error.tsx`,
  `components/primitives/Skeleton.tsx`.
- **Reproduction:** A slow route showed a blank page; the 404 and error pages
  carried no identification of the site.
- **Fix:** A root `loading.tsx` covers every route without its own; the
  skeleton carries the mark and the word "Loading"; the 404 and error pages
  carry the mark and the product name. The mark's breathing animation is
  inside `prefers-reduced-motion: no-preference`.
- **Verification:** `/nope-404` returns 404 with the branded page; the
  skeletons render on a throttled navigation.

---

## Not defects

Recorded so they are not re-investigated:

- A React hydration warning seen in development was traced to Playwright
  injecting `style="caret-color: transparent"` for screenshots. It does not
  occur in a normal browser or in the production build.
- `semver` appears in a development-only dependency path. No compatible
  low-risk upgrade exists that does not pull a breaking major; it is recorded
  in the security report rather than forced.

---

## Task 003E — 2026-12-16

## D-016 · P1 · Dossier hydration error (React #418) in production

- **Where:** `web/src/app/investigate/[moleculeId]/page.tsx`, the row for a
  target not yet docked.
- **Reproduction:** Open any dossier with a queued docking job (for example
  `/investigate/AIWRTTMUVOZGPW-HSPKUQOVSA-N`) on the live site: the console
  shows minified React error #418 at every width. In development: "In HTML,
  <details> cannot be a descendant of <p>".
- **Cause:** The row was a `<p>` holding `DockingProvenance`, which renders a
  `<details>`. The browser closes the `<p>` early, so the server HTML and the
  client tree differ.
- **Fix:** The row is a `<div>`, styled as a dashed card matching a completed
  target's footprint.
- **Verification:** New test "pages serve HTML the browser parses as written"
  in `web/tests/data-integrity.test.mjs` fails against the live site and
  passes on the fix; 0 page errors across 17 routes x 12 widths.

## D-017 · P3 · Permissions-Policy logged a console error on every page

- **Where:** `web/next.config.ts`.
- **Cause:** `interest-cohort=()` is a token browsers no longer recognise.
- **Fix:** Removed; the header keeps camera, microphone and geolocation off.

## D-018 · P3 · Footer "Explore" links sat 12px right of their label

- **Where:** `web/src/components/shell/Footer.tsx`. **Fix:** the list is pulled
  back by the links' own padding.

## D-019 · P3 · Square corners off the radius scale

- **Where:** the pipeline's "in progress" tag (`Pipeline.tsx`), the
  investigation hits list (`investigate/page.tsx`), the focus ring of a bare
  `.amr-record` summary (`story.css`), the mark on the 404 and error pages.
- **Fix:** each takes its radius from the scale (`tag`, `card`, round mark).

## D-020 · P2 · Diagram lettering under 9.5px on phones

- **Where:** `Pipeline.tsx` (a "40%" inside a glyph, 5.7–8.5px),
  `MicrobeBench.tsx` (numbered markers, 7.2px at 320), `Training.tsx` (the
  learning diagram, 6px at 320).
- **Fix:** The "40%" is removed (the threshold is named beside it). The
  markers grow below 480px. The learning diagram drops its lettering below
  480px and names its steps in a list underneath.
- **Verification:** The 12-width audit finds no diagram text under the floor;
  the only sub-9.5px glyph left is a decorative `aria-hidden` arrow.

## D-021 · P3 · Repurposing examples cramped on phones

- **Where:** `web/src/app/page.tsx`. **Fix:** one column below `md`.

## D-022 · P2 · "Model scores computed" showed a raw date string

- **Where:** `web/src/lib/queries/core.ts` (`String(Date)`, so the dossier read
  "Tue Sep 29"). **Fix:** ISO date. Found in Task 003F.

## D-023 · P2 · Research Explorer panel wider than the page at 1024px

- **Where:** `story.css`, three-column explorer from 1024px. **Fix:** three
  columns start at 1180px. Guarded by the header and overflow sweep in
  `web/tests/explorer.test.mjs`.

## D-024 · P3 · Overlapping labels in the learning diagram

- **Where:** `Training.tsx`: "new medicine" ran into "AI-predicted activity".
  **Fix:** the second label sits on its own line.

## Not defects (Task 003E)

- **`/docking` returns 404 on the live site.** Intentional since `2dc08b9`
  (2026-10-03): `proxy.ts` hides docking operations unless `AMR_DOCKING_OPS=1`.
  Pages now show the site's branded not-found page; the API keeps a plain 404.
- **Docking-link prefetch 404s on a local build run with ops off.** Static
  pages are prerendered with the build machine's `.env.local`; a local build
  with `AMR_DOCKING_OPS=1` and a server started with `=0` keeps the link in
  `/future` and `/credits`. Vercel builds without the variable, so production
  is unaffected.
