# The Future Vision page, archived

The public `/future` page was removed from the website in Task 003F (2026-12-22)
at the client's request. **The plans it described are not cancelled.** They live
in `docs/product/ROADMAP.md` and `docs/product/prds/` (PRD-001, 003, 010, 011 and
012 above all). This folder keeps the page's own source so its wording and
drawings can be recovered without digging through git.

| File | Was |
| --- | --- |
| `page.tsx` | `web/src/app/future/page.tsx` |
| `components.tsx` | `web/src/components/future/index.tsx` |
| `diagrams.tsx` | `web/src/components/future/diagrams.tsx` |
| `future.ts` | `web/src/lib/future.ts` |
| `orbit.txt` | The `Orbit` drawing from `web/src/components/story/InkCard.tsx`, and its styles from `story.css` |

Nothing here is compiled, linted, tested or served. The last commit that served
the page is `236d2ba`; restoring it means moving these files back and restoring
the "future vision data" tests from `web/tests/interpretation.test.mjs` at that
commit, which stop a plan from reading as a delivered feature.
