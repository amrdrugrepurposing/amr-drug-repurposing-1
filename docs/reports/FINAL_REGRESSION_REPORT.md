# Final regression report — Task 003D

Every result below was produced locally on this machine against the production
build (`next build`, then `next start -p 3300`), with
`BASE_URL=http://127.0.0.1:3300`. A previous session produced misleading
failures by running the suites against the development port; the port was
verified before each run here.

Date: 2026-12-16. Branch: `feat/amr-intelligence-v2-finalization`.

## Build and static checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | Pass, exit 0 |
| ESLint | `npm run lint` | Pass, exit 0 |
| Production build | `npm run build` | Pass, exit 0 |
| Production server | `npx next start -p 3300` | Started, `/` 200 |

The build was run and passed on every iteration of this task; the last run is
the one reported here.

## Website test suites

Run with `node --test` against the production server on port 3300.

| Suite | Pass | Fail | Skipped | Exit |
| --- | --- | --- | --- | --- |
| `data-integrity.test.mjs` | 88 | 0 | 0 | 0 |
| `docking-status.test.mjs` | 4 | 0 | 1 | 0 |
| `interpretation.test.mjs` | 39 | 0 | 0 | 0 |
| `medicine-primary.test.mjs` | 3 | 0 | 0 | 0 |
| `science.test.mjs` | 11 | 0 | 0 | 0 |

The baseline was 87 data-integrity tests. The count rose to 88 because a test
was added for the related-medicine filter; two existing tests were updated for
behaviour that changed on purpose (section order, and the candidate list's new
default), and both kept their assertions rather than being weakened. The
single skip in the docking suite is the pre-existing one: it needs a running
docking queue.

## HTTP smoke tests

Against the production server:

| Route | Status |
| --- | --- |
| `/` | 200 |
| `/dashboard` | 200 |
| `/investigate` | 200 |
| `/methodology` | 200 |
| `/future` | 200 |
| `/docking` | 200 |
| `/models/RF-mrsa-v4` | 200 |
| `/api/health` | 200 |
| `/nope-404` | 404, branded not-found page |

## Security headers

`curl -sI http://localhost:3300/` returned all six configured headers. See
`SECURITY_AUDIT_REPORT.md` for the list and for the deliberate absence of a
Content-Security-Policy.

## Responsive

Measured in the browser by comparing `document.documentElement.scrollWidth`
with `clientWidth`, which is the method `CLAUDE.md` requires.

- The 27px overflow every route carried at 320px is gone (footer).
- `/docking/[jobId]`, which overflowed at 1440, 1280, 1024, 768, 430, 400, 360
  and 320px, no longer does.
- The overview measures zero overflow at 320, 360, 390, 820 and 1672px.
- The pathogen tabs, which clipped two species names on a phone, stack below
  420px.

No overflow was fixed with `overflow: hidden`.

## Browser checks

On the production server, with no console errors:

- The Research Explorer opens on Ctrl+K and from its trigger, focus lands in
  the combobox, chapter counts match the results, the preview follows the
  focused item, Enter opens the first match, Escape closes and returns focus
  to the trigger. Verified at desktop, tablet and phone widths.
- The study filter's custom select opens, keyboard-navigates and submits.
- The folded dossier sections open and close, and their content is present in
  the served HTML when closed.

## Not run in this session

Recorded rather than claimed:

- **Python suite.** The baseline is 348 passed, 11 skipped. It was not re-run
  in this session; no Python file was changed by this task.
- **Model artifact checksums.** Not re-verified in this session. No model file
  was touched, and no scientific output was changed.
- **`npm ci` from clean.** Not re-run in this session.
- **Performance before/after measurements.** Not captured. No performance
  claim is made in any Task 003D document.
- **Screen-reader review.** No screen reader is available in this environment.
  The accessibility work here is keyboard, contrast, naming, shape-with-colour
  and touch-target work, verified in the browser. It is not a claim of WCAG
  conformance.

---

## Task 003E rerun — 2026-12-17

Production build of `feat/amr-final-craftsmanship`, `next start` on :3300
(docking ops on) and :3301 (ops off).

| Suite | Pass | Fail | Skip |
| --- | ---: | ---: | ---: |
| data-integrity | 102 | 0 | 0 |
| science | 11 | 0 | 0 |
| interpretation | 39 | 0 | 0 |
| medicine-primary | 3 | 0 | 0 |
| docking-status | 4 | 0 | 1 |
| explorer (new) | 7 | 0 | 0 |
| Python (`pytest tests/`) | 348 | 0 | 11 |

`tsc` and lint clean; build exit 0; four model checksums match the manifest.
New regression tests: block-in-paragraph HTML (the D-016 hydration error),
credits privacy and wording, Research Explorer keyboard and race behaviour,
the phone menu. Full record: `TASK_003E_FINAL_CRAFTSMANSHIP_REPORT.md`.
