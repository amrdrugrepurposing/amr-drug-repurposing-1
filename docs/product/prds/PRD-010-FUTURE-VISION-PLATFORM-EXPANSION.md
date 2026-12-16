# PRD-010 — Future Vision and Platform Expansion

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | `/future` page implemented and merged to `master`; everything it describes beyond the website is unbuilt. Its stages are product stages, not the work order: the work order is `docs/product/ROADMAP.md`. Reconciled 2026-12-16 (Task 003C) |
| Related | PRD-001, PRD-002, PRD-003, PRD-004, PRD-006, PRD-007, PRD-011 |

## 2. Long-term product direction
From research prototype to scientific intelligence website to standalone software to connected cloud ecosystem to institutional research platform. The order is a dependency order, not a schedule.

## 3. Proposed product divisions (working names, not finalised)
AMR Web (exists), AMR Intelligence (in development), AMR Evidence (in development), AMR Studio, AMR Cloud, AMR Enterprise, AMR Developer (planned or concept).

## 4. Proposed research areas
Graph-based models, calibrated and uncertainty-aware outputs, richer evidence integration, independent validation, broader disease coverage. Combination therapy and multi-disease prediction need separate scientific and safety review and are not scoped.

## 5. Desktop software
See PRD-003. Researcher workspace, local data, reports, offline use, updates, governed compute visibility. Not built.

## 6. Infrastructure aspirations
Hybrid local and cloud, observability, backup and recovery, governed CPU and GPU resources. Oracle Cloud feasibility is unverified (PRD-001). GPU docking is PRD-011.

## 7. Institutional collaboration
Universities, laboratories, industry teams, independent reviewers. No partnership exists and none may be implied.

## 8. Commercial considerations
Possible: academic and institutional licensing, partnerships, private deployment, IP evaluation. No revenue, agreement, patent or clearance exists.

## 9. Validation requirements
Each stage that touches science needs independent review first. Planned items stay worded as planned until they exist.

## 10. Roadmap dependencies
Typed data contracts and the evidence components (done on the branch) precede Studio. Security work (PRD-006) precedes any cloud or multi-user feature. Model governance (PRD-007) precedes broader modelling.

## 11. Engineering preparation done in Task 003
Typed contracts (`lib/models.ts`, `lib/interpretation.ts`, `lib/future.ts`), presentation separated from logic, reusable components, status vocabulary in one file (`lib/evidence.ts`), tests that stop planned features reading as delivered.

## 12. Presentation rules for `/future`
Status words only (Implemented, In development, Planned, Research concept, Requires validation); no dates, figures, benchmarks, partners or fake dashboards; concept interfaces labelled "Future Product Concept".
