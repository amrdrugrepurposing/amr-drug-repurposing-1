# PRD-009 — Premium Website Experience

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Implemented: nine-section dossier, `/methodology`, `/future`, model cards, loading and empty states; merged to `master` 2026-12-15; final polish in Task 003C. Reconciled 2026-12-16 (Task 003C) |
| Related | PRD-005, PRD-008, `docs/reports/WEBSITE_REDESIGN_REPORT.md` |

## 2. Design direction
Keep the existing identity: warm paper, Bricolage Grotesque, Literata and Geist Mono, 2px corners. Refine rather than replace. Restraint on the research surfaces; ambition only on `/future`. No gradients, glassmorphism, decorative motion or confidence badges.

## 3. Information architecture
Navigation: Overview, Dashboard, Methodology, Future Vision. The existing story page `/methods` stays and is linked from the methodology page and footer.

## 4. Medicine intelligence experience
Nine lettered sections: A header, B evidence summary, C prediction overview, D understanding the result, E medical background, F experimental evidence, G computational structural evidence, H clinical evidence, I limitations. One kind of evidence per section; no combined score.

## 5. Reusable components
`web/src/components/evidence/` and `web/src/components/future/`. Eight evidence classes with a shape, a word and a colour, so meaning survives greyscale.

## 6. Responsive design
Verified with Playwright at 1440, 820 and 400 px by comparing `scrollWidth` and `clientWidth`. Horizontal scrolling is allowed only inside the section chips.

## 7. Accessibility
Semantic headings, a labelled search form, table captions and header scopes, visible focus, status never colour-only, reduced-motion respected.

## 8. Performance
Pages are server components. No new dependency. The new client code is limited to existing interactive pieces.

## 9. Acceptance criteria
Builds and lints clean; data-integrity and science tests pass; no horizontal overflow at the three widths; planned features are never worded as delivered.

## 10. Known issue carried over
`/dashboard` overflowed horizontally at 820 px before this work. Not part of this PRD's delivery.
