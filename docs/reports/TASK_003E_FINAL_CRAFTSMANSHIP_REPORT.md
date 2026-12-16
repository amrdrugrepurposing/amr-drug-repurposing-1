# Task 003E — Final craftsmanship report

Date: 2026-12-16 to 2026-12-17. Branch `feat/amr-final-craftsmanship`, from
`master` `3cddbc9` (the commit live at https://amr-drug-repurposing.vercel.app).

A finishing pass on AMR Intelligence 2.0 inside its existing art direction,
plus a new credits page and, at the owner's request during the task, ink title
cards on the editorial pages, a phone menu and hover motion on the overview.
No science changed: no model, prediction, threshold, ranking or database
record was touched.

## 1. Status

Done and verified locally. Everything in §6 passes on a production build.

## 2. Skills used

| Skill | Where it decided something |
| --- | --- |
| impeccable, frontend-design, design-taste-frontend | Art-direction check on every page; the end-credits direction for `/credits` after the owner found the first version "messy" |
| emil-design-eng, design-motion-principles | Motion budget for working pages (unchanged 320 ms ceiling); chosen over top-design because this is a data and research product. The editorial-page exception in DESIGN_SYSTEM §7 was the owner's request |
| systematic-debugging | Hydration error #418 traced to `<details>` inside `<p>`; CLS traced to the footer through `layout-shift` sources |
| webapp-testing, c0x12c-browser-qa, break-ui | Playwright audit at 12 widths; the new explorer and phone-menu tests |
| codeguard, c0x12c-security-checklist | The baseline CSP and what it does not stop |
| test-driven-development | The hydration test was shown failing against the live site before the fix |
| vercel-react-best-practices | Server components by default; `/credits` is static; client JS limited to `Reveal`, the menu and the explorer |
| verification-before-completion | Every claim below has a command or capture behind it |

## 3. Pages

| Page | Change |
| --- | --- |
| Overview `/` | Chapter markers "01 / 03"; repurposing examples one column on phones; diagram lettering legible at 320 px; capsule shelf no longer moves vertically on load; a damped "jiggle" on hover for the shelf, the molecule and the card capsules |
| Dashboard | The three headline figures line up: one column with numbers in a column on phones, CSS subgrid rows from `sm` |
| Investigate, dossier | Hits list radius; the not-yet-docked row is a dashed card and no longer breaks hydration |
| Methodology | Ink title card with a "sieve" drawing (model → docking → evidence); chapters reveal as they arrive; the learning diagram names its steps in a list below 480 px; a link to Behind the Research |
| Future Vision | Ink title card with a slowly turning orbit drawing; chapter markers and reveals |
| Credits `/credits` (new) | "Behind the Research": people as film credits, three disciplines, the studio, academic context, public resources as an index, software as a spec sheet, the journey, a closing ink card. Content in `web/src/lib/credits.ts` |
| Model cards | Unchanged apart from shared header and footer |
| `/docking` (ops off) | Branded not-found page instead of a bare text 404 |
| Header | "Credits" in the capsule switch; on phones a Menu button opens every page as a bento sheet |
| Footer | Explore list aligned with its label; "Credits & Acknowledgements" link |
| 404, error | Round mark, matching header and footer |
| Research Explorer | "Behind the Research" is a result |

## 4. Bugs fixed

D-016 to D-021 in `BUG_FIX_REGISTER.md`. The serious one: **React hydration
error #418 on every dossier with a queued docking target, live in production
today** (D-016). Also: a console error on every page from an obsolete
`Permissions-Policy` token, the 0.38 layout shift (see §5), diagram text down
to 6 px on phones, a misaligned footer list, and square corners off the radius
scale.

## 5. Performance

`FINAL_PERFORMANCE_REPORT.md`. CLS 0.382 → 0 on three pages, 0.223 → 0 and
0.034 → 0 on two more. JavaScript +1 to +2 KB per route.

## 6. Verification

| Check | Result |
| --- | --- |
| `npm ci` | exit 0 |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit` (all) | 1 moderate, `semver` ReDoS, development-only (unchanged, recorded) |
| `tsc --noEmit`, `npm run lint` | 0 errors |
| `npm run build` | exit 0 |
| data-integrity | 102 pass, 0 fail (88 before; 14 new) |
| science | 11 pass |
| interpretation | 39 pass |
| medicine-primary | 3 pass |
| docking-status | 4 pass, 1 skipped (unchanged) |
| explorer (new) | 7 pass |
| Python suite | 348 passed, 11 skipped (baseline 348 / 11) |
| Model checksums | RF-ecoli-v4, RF-kpneumoniae-v5, RF-mrsa-v4, RF-mtb-v5: all MATCH sha256 and bytes in `src/updater/model_manifest.json` |
| CSP | 0 violations across nine routes; CSV export, structure SVGs, explorer work |

New tests:

- "pages serve HTML the browser parses as written" — no block element inside
  an open `<p>` on any public route or on a dossier with a queued target.
- "the credits page names people without exposing them" — no e-mail address
  or phone number; "implies no endorsement" present; no efficacy language.
- `web/tests/explorer.test.mjs` — Ctrl/Cmd+K, Escape with focus return,
  outside click, live count and arrow keys, Enter navigation, an older slow
  response never replacing a newer one, and the phone menu.

## 7. Responsive

Widths: 1920, 1672, 1440, 1280, 1024, 820, 768, 430, 400, 390, 360, 320.

- **Full audit, mid-task build** (17 routes x 12 widths, production build):
  no horizontal overflow anywhere (`scrollWidth - clientWidth` <= 0), 0 page
  errors. The sub-9.5 px diagram text it found was then fixed (D-020).
- **Targeted checks on the final build**: `/credits`, `/future`,
  `/methodology` at 1440 and 390 (no overflow, no console errors); the
  header row and phone menu at 320, 360, 390, 430 and 768 (button on the
  brand's row at every phone width, capsule switch from 768); dashboard
  figures at 320, 390, 820 and 1440 (numbers aligned).
- **Final full rerun**: started on the final build and stopped partway at
  the owner's request to finish; its screenshots up to the model card are in
  `after/`. Not every route was re-shot after the last header change.

Screenshots: `docs/reports/visual/task-003e/before/` (live production,
`audit.json` included) and `after/`.

## 8. Accessibility

- Phone menu: native modal `<dialog>`, focus moves in, Escape closes and
  returns focus to the button, `aria-current` on the page you are on, 44 px
  targets. Tested.
- Every ink-card drawing has an `aria-label` that calls it an illustration.
- Chapter markers read "05 / 07" in text (the screen-reader-only "of 7" was
  removed: it leaked into copied text).
- All new motion is inside `prefers-reduced-motion: no-preference`; printed
  pages show every reveal-held block.
- Not done: a screen-reader pass (none available in this environment).

## 9. Security

S-004 in `SECURITY_AUDIT_REPORT.md`: a baseline Content-Security-Policy. It
does not stop injected inline script; the nonce policy remains an owner
decision. Six existing headers unchanged. No credential was printed, rotated
or written; no database write; migration 0006 not re-applied.

## 10. The production `/docking` 404

Intentional access gating since `2dc08b9`, not a defect. Detail and
verification in `AMR_V2_RELEASE_READINESS_REPORT.md`, "Task 003E update".

## 11. Credits: owner confirmation needed

Roles are as the owner stated them on 2026-12-16; programmes and colleges are
from each person's own CV. Before wide sharing, the owner should confirm:

1. **Yash Prajapati's contribution.** Listed as "Contributor" with no
   description, because no specific contribution was documented.
2. **Kush Patel's and Aryan Modi's public wording**: "Co-founder, research",
   B.Pharm, S.K. Patel College of Pharmaceutical Education and Research,
   Ganpat University, and the Research Conclave 2026 second prize.
3. **"Letter of Appreciation"** is stated from the technical lead's CV only.
4. **"Carried out for the university's pharmacy college"** comes from the
   same CV. No institution is presented as a sponsor or partner.
5. **Mentors or faculty**: none are named, because none were given.

Not published: e-mail addresses, phone numbers, photographs, any award not
for this project.

## 12. Known gaps

- Nonce-based CSP (owner decision).
- Screen-reader verification.
- `.amr-card` is unlayered CSS (TD-24); docking-link visibility on static
  pages is fixed at build time (TD-25).
- The development server's hot reload can briefly show a hydration warning
  after a CSS edit; it does not occur on a production build.
