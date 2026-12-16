# PRD-005 — Website Improvement

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Partly implemented: loading, empty, not-found and database-error states; accessibility sweep; responsive layout at 1440 to 360px; trigram search indexes (migration 0006). Open: SEO, search relevance, export pagination. Reconciled 2026-12-16 (Task 003C) |
| Created | 2026-12-14 |
| Constraint | Scientific rules in `CLAUDE.md` are fixed and not up for redesign. |

## 2. Executive summary
Improve usability, accessibility, performance and transparency of the Next.js
site without changing its scientific claims.

## 3. Problem statement
The site works but has not been assessed systematically for accessibility,
performance or search quality, and some operational wording is hard-coded.

## 4. Current implementation (verified from the source tree)
- Routes: `/`, `/investigate`, `/investigate/[moleculeId]`, `/methods`,
  `/dashboard`, plus local-only `/docking`, `/docking/[jobId]`.
- API: search, conditions, structure, lab-records, two CSV-style exports
  (`approved-medicines`, `repurposing-candidates`), health, docking (gated).
- `error.tsx` and `robots.ts` exist. There is no `loading.tsx`, custom `not-found.tsx` or
  sitemap file (Next.js serves its default not-found route).
- Scientific display rules are in `web/src/lib/science.ts`, pinned by
  `web/tests/science.test.mjs`. The 87-test data-integrity suite passes 87/87 against the local site (2026-12-14).
- Fonts are self-hosted; motion components exist.

## 5. Proposed requirements
Audit then improve, in priority order: accessibility, performance, loading and
error states, search, SEO, exports.

## 6. Goals
WCAG 2.2 AA target (to be measured); fast first load; clear loading and error
states; better discovery.

## 7. Non-goals
Changing predictions, thresholds or claims; new models; redesign of the brand.

## 8. Target users
Researchers, mentors, clinicians browsing results, reviewers.

## 9. User stories
- Find a medicine by name or condition quickly, with filters.
- Understand what a number means and its limits without leaving the page.
- Export what I am looking at, with its caveats.

## 10. Functional requirements
1. Accessibility audit and fixes (keyboard, contrast, labels, reduced motion).
2. Loading skeletons and a not-found page.
3. Search and filter refinements (by pathogen, evidence grade, docking status).
4. Sitemap, metadata, structured data where accurate.
5. Exports carry the same disclaimers as the page.
6. Replace hard-coded counts with live reads.

## 11. Non-functional requirements
Core web vitals targets to be set after a baseline. Works at 400 to 1440 px.

## 12. Architectural considerations
Keep server components for data; avoid adding client JS. Respect the pooler
(no pipelined queries, short idle timeout).

## 13. Dependencies
None blocking. Desktop work (PRD-003) benefits from any componentisation.

## 14. Security considerations
No new public write paths. Keep docking ops gated. Escape all rendered
scientific text. No secrets in `NEXT_PUBLIC_*`.

## 15. Risks and limitations
A UI change can imply a scientific claim: every change needs a rules review.
Search changes can alter which medicines appear.

## 16. Acceptance criteria
Accessibility scan shows no critical issues; science and data-integrity suites
pass unchanged; no percentage appears without its label; `npm run build` passes.

## 17. Testing requirements
Playwright responsive checks at 1440/1024/760/400 px, automated accessibility
scan, existing suites, manual review of every changed claim.

## 18. Implementation milestones
1. Baseline audit. 2. Loading/error/not-found. 3. Accessibility. 4. Search.
5. SEO and exports.

## 19. Open questions
Target audience priority? Is a public launch planned? Language support?

## 20. Estimated complexity
Medium.

## 21. Dependencies on other PRDs
Light dependency on PRD-006 (TLS) before heavier public use.
