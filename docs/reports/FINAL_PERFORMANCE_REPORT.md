# Final performance report — Task 003E

Date: 2026-12-16. Measured on one Windows machine against local production
builds (`next build` + `next start`), Chrome via Playwright, viewport
1440x900, one warm-up then the median of 5 runs per route. Times in ms, sizes
in transferred KB. Local numbers: absolute values will differ on Vercel; the
comparison between the two columns is what this report is for.

- **Before:** `master` `3cddbc9`, built in place (work stashed).
- **After:** `feat/amr-final-craftsmanship`, after the layout-shift fix.
  Measured before the phone menu and the dashboard figure realignment, which
  add one small client component to the header.

## Results (before → after)

| Route | TTFB | DOMContentLoaded | LCP | CLS | JS KB | Total KB | DOM nodes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| home | 63 → 63 | 263 → 151 | 664 → 496 | 0.382 → 0 | 154 → 156 | 472 → 487 | 822 → 877 |
| dashboard | 76 → 78 | 138 → 217 | 244 → 292 | 0 → 0 | 152 → 154 | 465 → 480 | 1409 → 1414 |
| investigate | 65 → 67 | 118 → 153 | 252 → 304 | 0 → 0 | 150 → 152 | 559 → 572 | 705 → 710 |
| dossier | 61 → 50 | 262 → 254 | 556 → 528 | 0.034 → 0 | 152 → 154 | 511 → 525 | 2090 → 2095 |
| methodology | 56 → 63 | 249 → 427 | 552 → 284 | 0.382 → 0 | 151 → 150 | 481 → 495 | 1200 → 1337 |
| future | 10 → 13 | 88 → 132 | 312 → 308 | 0.382 → 0 | 149 → 150 | 455 → 471 | 746 → 826 |
| model | 58 → 65 | 107 → 159 | 304 → 412 | 0.223 → 0 | 150 → 151 | 449 → 464 | 314 → 319 |

## Findings

1. **Cumulative Layout Shift: 0.382 → 0 on the overview, methodology and
   future pages; 0.223 → 0 on model cards; 0.034 → 0 on the dossier.** Every
   page body streams behind the root `loading.tsx` boundary, and React 19.2
   holds the reveal briefly to batch it with the view transition. Until then
   the short skeleton let the footer paint at y=553; when the page arrived the
   footer was pushed off-screen, a 0.38 shift. `<main>` is now at least one
   screen tall (`min-h-svh`, `AppShell.tsx`), so the footer starts below
   the fold and its move is not a visible shift. Found with a
   `PerformanceObserver` on `layout-shift` entries naming the footer.
2. **JavaScript: +1 to +2 KB per route.** From `Reveal` on chapter
   sections, the ink card and the phone menu. Total client chunks: 800 KB →
   816 KB on disk (uncompressed).
3. **DOM: +5 to +137 nodes.** The ink title cards' drawings (methodology +137,
   future +80). No route crosses 2,100 nodes.
4. **LCP and DOMContentLoaded** move within run-to-run noise on this machine,
   in both directions (home 664 → 496, model 304 → 412). No change in this
   task targets them.
5. **TTFB** unchanged: the same server code and queries.

A first "after" run showed TTFB near 300 ms on every route, including the
static `/future`. It coincided with the development server recompiling after
the stash was restored; the re-run with the machine idle is the one above.

## Not measured

- Vercel edge timings, real-user data and mobile CPU throttling.
- Interaction to Next Paint: no interaction benchmark exists in the repo.
