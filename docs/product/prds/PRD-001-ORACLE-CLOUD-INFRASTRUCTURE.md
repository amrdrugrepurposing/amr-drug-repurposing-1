# PRD-001 — Oracle Cloud Infrastructure

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Draft, planning only. Nothing is provisioned. Roadmap priority 2 (feasibility). Reconciled 2026-12-16 (Task 003C) |
| Owner | Project owner |
| Created | 2026-12-14 |
| Scope | Software architecture level. No resources are created by this document. |

## 2. Executive summary
Move the long-running backend workers (batch docking, update worker) from an
operator's PC to Oracle Cloud Infrastructure (OCI), so docking no longer depends
on one machine being on. The website stays on Vercel and the data stays on
Supabase.

## 3. Problem statement
Docking progress stopped when the operator's machine stopped: 0 workers online,
3,478 jobs queued at 2026-12-14. The earlier free-notebook and GCP routes were
retired. There is no hosted place for workers to run.

## 4. Current implementation (verified 2026-12-14)
- Two worker images exist locally: `amr-docking:latest`, `amr-worker:latest`
  (built from `docker/docking/Dockerfile`, `docker/worker/Dockerfile`).
- Workers are stateless. They share only Supabase Postgres and Storage and can
  run on any Docker host (`docs/infrastructure/BATCH_DOCKING.md`).
- Queue uses leases and heartbeats; a crashed worker's jobs return to the queue.
- Local host: 8 threads, 16 GB RAM, GTX 1650 (4 GB). Docker GPU passthrough works.
- No CI/CD, no infrastructure-as-code and no monitoring exist in the repository.

## 5. Proposed requirements
Host the two existing images on OCI compute, with secrets held outside the
image, logs collected centrally and the queue monitored.

## 6. Goals
- Run the docking worker unattended on OCI against the existing Supabase queue.
- Run the update worker on demand or on an approved schedule.
- Keep the image, queue and results unchanged.

## 7. Non-goals
- No change to docking parameters, engine or scoring. No GPU docking engine in
  this PRD (that needs separate scientific review).
- No migration of Supabase or Vercel.
- No provisioning as part of this document.

## 8. Target users
Project owner and engineers operating the workers.

## 9. User stories
- As the operator I start N workers on OCI and see them appear in the queue status.
- As the operator I stop them without losing leased jobs.
- As the operator I rotate a credential in one place and redeploy workers.

## 10. Functional requirements
1. Run `amr-docking` containers on OCI compute with configurable concurrency.
2. Pull images from a registry (OCI Container Registry or equivalent).
3. Inject `DOCKING_DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` at run
   time from a secret store, never from the image.
4. Restart a failed container; honour the 40 s stop grace.
5. Provide an approved path to run the update worker (`--check`, `--dry-run`, run).

## 11. Non-functional requirements
- Reproducible: image tag pinned by digest in deployment.
- Outbound-only networking; workers expose no inbound ports.
- Logs retained and searchable; cost bounded by a stated budget cap.

## 12. Architectural considerations
Options to compare (all **pending verification**): a single VM running Docker
Compose; several small VMs; Container Instances; Kubernetes (OKE). Smallest
option that meets the above is preferred. Region choice should weigh latency to
Supabase `ap-south-1`. ARM (Ampere) versus x86: the Vina binary pinned in the
image is `linux_x86_64`, so ARM would need a separate verified build. Treat that
as a blocker until tested.

## 13. Dependencies
PRD-006 (credential handling, TLS), PRD-004 (monitoring). Requires an OCI account
and an owner-approved budget.

## 14. Security considerations
Least-privilege IAM; secrets in OCI Vault or equivalent; no credentials in
images or Git; database access via the pooler over TLS (`sslmode` must be set,
see `docs/infrastructure/SECURITY.md`); private subnets with egress only.

## 15. Risks and limitations
- Free-tier or GPU capacity availability: **unverified, do not assume**.
- Pricing and region limits: **pending verification**.
- ARM incompatibility with the pinned Vina binary.
- Pooler connection limits (200 observed) with many workers.
- Single-account concentration risk.

## 16. Acceptance criteria
- A worker on OCI claims and completes a job and `status` shows it online.
- Stopping the instance returns its jobs to the queue within the lease window.
- No secret appears in the image, repository or logs.
- Monthly cost is within the owner's stated cap.

## 17. Testing requirements
Dry-run in a non-production queue first (`docking-testdb` profile). Verify image
digest, `--check` for the update worker, and a controlled one-job claim.

## 18. Implementation milestones
1. Verify OCI availability, pricing, region, ARM/x86 (research only).
2. Choose hosting option and write infrastructure-as-code.
3. Secret store and registry.
4. Single-worker pilot with approval.
5. Scale-out and monitoring.

## 19. Open questions
Budget cap? Region? Is GPU hosting wanted, and which scientific validation
gates it? Who holds the OCI account?

## 20. Estimated complexity
Medium. Mostly operations, little application code.

## 21. Dependencies on other PRDs
Needs PRD-006. Feeds PRD-002 and PRD-004.

## Cross-references (added 2026-12-14)
- GPU-capable compute and Oracle Cloud GPU feasibility are assessed in PRD-011; capacity and cost stay unverified until checked there.
- Long-term direction: PRD-010 (Future Vision and Platform Expansion).
