# Website redesign report

Branch `feat/amr-intelligence-v2`. Not deployed. The existing identity (warm paper, Bricolage Grotesque, Literata, Geist Mono, 2px corners) is kept.

## Changes

- **Medicine page** rebuilt as a nine-section dossier: A header, B evidence summary, C prediction overview, D understanding the result, E medical background, F experimental evidence, G computational structural evidence, H clinical evidence, I limitations. The existing data fetching and per-query graceful degradation are kept. The "other medicines to investigate" list is kept below.
- **/methodology**: scope, sources, workflow, model cards rendered from stored records, how a score is read, evidence kinds, docking, limitations, version history.
- **/future**: ten chapters plus the ecosystem, AMR Studio concept (labelled Future Product Concept), and "Beyond CPU. A New Era of Computational Research." Status words only; no dates, benchmarks, partners or fake data.
- **Navigation**: Methodology and Future Vision added to header and footer; mobile nav sizing tightened for five items.
- **Clinical evidence**: search, condition and status filters as a plain GET form, so every view has a URL.

## Visual evidence

Before: `docs/reports/visual/before/` (18 images). After: `docs/reports/visual/after/` (medicine desktop and mobile, /future and /methodology mobile).

## Verification

See the final section of `docs/reports/TASK_003_PROGRESS.md` for the command results recorded at completion.

## Known issues

- `/dashboard` overflowed horizontally at 820 px before this work and was not changed.
- Homepage, dashboard and search were audited but not restyled; the redesign focused on the medicine dossier and the two new pages.
- Study results are not captured in the database, so clinical evidence shows registration status only.
