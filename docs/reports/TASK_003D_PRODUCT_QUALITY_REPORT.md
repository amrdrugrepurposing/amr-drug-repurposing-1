# Task 003D — product quality report

The final product-quality pass over AMR Intelligence 2.0: art direction
unified, the dossier rebuilt, confirmed defects fixed, security headers added,
and the regression suite re-run against the production build.

Companion documents: `docs/architecture/DESIGN_SYSTEM.md`,
`docs/reports/BUG_FIX_REGISTER.md`,
`docs/reports/SECURITY_AUDIT_REPORT.md`,
`docs/reports/FINAL_REGRESSION_REPORT.md`.

---

## 1. Executive summary

The site contained two generations of interface at once. Cards were square
because of one inherited token; the dossier had grown by accretion until the
same statement appeared in four places; search existed on one route only; and
every page overflowed sideways at 320px.

What changed:

- A four-step radius scale replaced `--radius-card: 2px` site-wide, with
  square corners kept only where a square shape carries meaning.
- The command palette was replaced by a navigation-anchored Research Explorer
  and mounted in the header, so search works from every route.
- The medicine dossier was reordered to how it is read, relettered to match,
  de-duplicated, and its candidate block now lists medicines related to the
  one being read rather than every candidate for the pathogen.
- Fifteen confirmed defects were fixed, including two that caused horizontal
  overflow and one that put the evidence summary before the evidence.
- Six security headers were added and verified live.
- All five website suites pass against the production build, with one test
  added and two updated for deliberate behaviour changes.

What this report does not claim: no performance measurement was taken, no
screen-reader review was possible, and the Python suite and model checksums
were not re-run in this session. Each is stated in the regression report.

## 2. Routes reviewed

| Route | Purpose | Changes made |
| --- | --- | --- |
| `/` | Overview and entry point | Hero rebuilt to the owner's mock; pipeline consolidated into one card with its duplicated yield row removed; pathogen tabs stack below 420px; radius scale applied |
| `/dashboard` | Research figures | Radius scale; the study list now folds; study filter spacing; document title |
| `/investigate` | Candidate discovery | Radius scale; search now in the header; document title |
| `/investigate/[moleculeId]` | Medicine dossier | Rebuilt: order, letters, folding, de-duplication, related medicines, enlarged structure figure |
| `/methodology` | Method in full | Diagram labels raised above the legible floor; disclosure containers given the card radius; a broken `#limits` anchor corrected to `#evaluation` |
| `/future` | Future vision | Diagram labels raised; transition rail removed; card radius |
| `/docking` | Docking campaign | Radius scale; document title |
| `/docking/[jobId]` | One docking job | Overflow at six widths fixed; document title |
| `/models/[version]` | Model cards | Radius scale; no claim changed |
| `/api/*` | Data routes | `q` capped on search and conditions; `noindex` header |
| 404 | Not found | Branded with the mark; wording already distinguished "no record here" from "no evidence" |
| Error boundary | Render failure | Branded with the mark; wording unchanged |

## 3. Legacy cards and sharp corners

The audit found the cause was a single token rather than a set of per-page
mistakes. Replaced with the scale documented in `DESIGN_SYSTEM.md` §4.

Square corners kept on purpose: chart axes and bars, timeline bars, table
cells, editorial dividers. Rounding a measurement makes it read as a card.

Specific legacy survivors corrected: the dashboard's `.amr-pill.amr-piece`,
the `.amr-record` disclosures on the methodology page, the lab box and yield
boxes in the pipeline, and the provenance disclosure on the docking section.

## 4. Information design

The dossier's section heights at 1440px, before and after:

| Section | Before | After |
| --- | --- | --- |
| What these results mean | 1759 | 1015 |
| Registered studies | 2636 | 198 (list folded) |
| What this cannot show | 608 | 367 |
| Approved medical use | 351 | 261 |
| Laboratory measurements | 359 | 328 |
| Molecular docking | 780 | 711 |

No statement was deleted. Each one now appears once: the can/cannot pair in
the interpretation section, the docking method in its explainer, the
limitations in their own section.

## 5. Scientific integrity

Checked explicitly, and unchanged by this task:

- Model scores keep their labels and are never presented as clinical
  probabilities.
- Only the four modelled species show a percentage.
- "No evidence found", "not yet checked" and "no effect" remain distinct.
- A registered study is not a successful treatment; a docking score is not
  demonstrated binding; an existing approval is not approval for a new
  indication.
- The related-medicine list is a recorded WHO ATC classification, and the page
  says so and says it is not a computed similarity.
- Folding a section hides nothing: the body is in the served HTML.

No model was retrained, promoted or replaced; no prediction changed; no
production database record was written.

## 6. Remaining visual limitations

- `.amr-record` disclosures inside the dossier still render square in the
  places where `rounded-control` was not applied.
- The hairline dividers between pipeline stages are faint enough at 1440px to
  be nearly invisible; the card edge carries the grouping instead.
- No performance measurement was taken, so no claim is made about bundle size
  or render time either way.
