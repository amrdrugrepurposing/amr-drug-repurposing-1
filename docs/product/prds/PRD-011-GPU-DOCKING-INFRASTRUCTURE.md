# PRD-011 — GPU Docking Infrastructure

**Status:** Planning only. No engine chosen, installed or benchmarked. Roadmap priority 6 (future infrastructure, needs scientific review). Reconciled 2026-12-16 (Task 003C).

## 1. Executive summary
Docking today uses AutoDock Vina 1.2.5 on CPU. This PRD defines how to assess GPU-capable alternatives and a modern compute environment without compromising existing results. It is documentation and planning only. No engine is chosen, installed or benchmarked, and no workload is run.

## 2. Existing AutoDock Vina infrastructure
Batch docking (`src/batchdock/`, `docs/infrastructure/BATCH_DOCKING.md`): 1,761 medicines x 4 targets = 7,044 jobs in a Postgres queue (`docking` schema), CPU workers in Docker, one solved protein per organism with its cofactor retained. Read live progress from `python -m src.batchdock status`; do not quote a count from this document. Older apo-pocket results (53 medicines) are stored separately.

## 3. Current computational limitations
CPU throughput bounds how many medicines can be docked. The run is paused with queued jobs. Per-job time, cost and energy are not recorded in a form that supports a comparison. No GPU path exists.

## 4. Objectives and non-goals
Objectives: a reviewed decision on whether any alternative engine is scientifically valid and operationally better; a plan that preserves history. Non-goals: choosing an engine now, replacing Vina, rerunning old results, claiming any speed-up.

## 5. GPU technology assessment requirements
Candidate list, hardware needs, driver and CUDA or other runtime dependencies, maturity, release cadence, and evidence of use in published work.

## 6. Alternative docking engine evaluation criteria
Scientific validation and published evidence; GPU compatibility; hardware requirements; software maturity; licensing and commercial use; maintenance and community; operating-system compatibility; Docker compatibility; reproducibility; interpretability of results; compatibility with existing data formats; infrastructure needs; integration complexity; long-term maintainability.

## 7. Scientific validation requirements
Faster is not better. An engine must be tested on known ligand-protein systems for pose reproduction and ranking against Vina on the same inputs, by an independent reviewer, before its scores are used. Scores from different engines are not interchangeable and are never merged into one scale.

## 8. Hardware compatibility requirements
Detect CPU and GPU, driver version and memory; report unsupported hardware clearly; never assume a GPU exists.

## 9. Docker and operating-system considerations
Containers must run on the existing CPU path unchanged. GPU containers need a supported runtime on the host. Windows, Linux and macOS support must be stated per engine.

## 10. Oracle Cloud feasibility
Verify GPU availability by region, quota, pricing and egress before relying on it. Treat all of it as unverified until checked. No resource is provisioned under this PRD.

## 11. Existing database compatibility
New engines write to new result records that name the engine and version. The existing `docking` schema and `amr.docking_results` are not altered or overwritten.

## 12. Historical result preservation
Keep all Vina results, original engine and model versions, configurations, provenance and audit history. Migration is additive.

## 13. Software architecture requirements
An engine interface that records engine name, version, configuration hash and hardware. Reproducible runs from a stored configuration. No engine-specific logic in the website.

## 14. AMR Studio integration requirements
Hardware detection, resource availability, service health, version visibility, logs, artifact management, historical result inspection and reproducibility information, without presuming a specific engine. See PRD-003.

## 15. Infrastructure security and governance
Access control on compute, no credentials in images, audited job submission, owner approval to start any worker. See PRD-006.

## 16. Licensing and commercial considerations
Check each engine's licence for academic, institutional and commercial use before adoption. Record the result in the assessment.

## 17. Cost assessment requirements
Measure, do not assume: cost and energy per docked ligand on the current CPU path and on any candidate, with the method stated. No figure is published until measured.

## 18. Migration risks
Silent score-scale mixing; loss of provenance; unreproducible runs; driver drift; vendor lock-in; licensing surprises; cost overruns.

## 19. Independent review and approval gates
1. Written assessment complete. 2. Independent scientific review of validation results. 3. Owner approval for a pilot. 4. Pilot on a small set with results kept separate. 5. Review of the pilot. 6. Owner approval to extend. Each gate is logged.

## 19b. Evaluation requirements
Any candidate engine is evaluated under the lifecycle rules in PRD-012: a frozen input set, metrics defined before the run, a reproducible run recorded with its software versions and artifact checksums, uncertainty reported with every comparison, and the result published whether or not it favours the new engine. A docking engine is judged on pose reproduction and ranking agreement against AutoDock Vina on the same inputs, never on speed alone. Scores from two engines are never merged into one scale, and the person proposing the change does not review it.

## 20. Acceptance criteria
Assessment document exists with every criterion in section 6 answered with evidence; validation protocol approved; preservation plan reviewed; no existing result changed.

## 21. Open technical and scientific questions
Which engines merit assessment? Does GPU docking reproduce Vina rankings on this project's targets? What are the true per-ligand costs? Is a cloud GPU needed at all for the remaining queue? How are scores from two engines reported side by side without merging?

## 22. Related
PRD-001, PRD-002, PRD-003, PRD-004, PRD-006, PRD-007, PRD-010, PRD-012.
