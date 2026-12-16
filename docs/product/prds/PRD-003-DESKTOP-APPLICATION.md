# PRD-003 — Standalone Desktop Application

## 1. Metadata
| Field | Value |
| --- | --- |
| Status | Draft, exploratory. No framework is chosen. Presented publicly as "AMR Studio" (planned) on `/future`. Roadmap priority 3. Reconciled 2026-12-16 (Task 003C) |
| Created | 2026-12-14 |

## Update 2026-12-14 (Task 003): AMR Studio requirements
The long-term product is a researcher workspace, working name **AMR Studio**, not only a packaged website. Proposed capabilities: Windows, macOS and Linux support (aspiration); medicine intelligence and evidence exploration; model transparency and methodology inspection; interactive viewing of existing molecular assets; research projects; local data management; dashboards; report generation and export; secure local and cloud connectivity; offline access to synchronised data; automatic updates; installer and onboarding.
Governed compute interface (conceptual, no docking engine selected): CPU and GPU detection, resource availability, local and cloud service connectivity, service health, software version visibility, operational logs, research artifact management, historical result inspection and reproducibility information. See PRD-011 section 14.
Engineering preparation already made on the website: typed data contracts, presentation separated from logic, reusable components, centralised status vocabulary. The desktop application is not built and is not part of Task 003. See PRD-010.

## 2. Executive summary
Package the existing website, plus a local worker manager, as an installable
desktop application that can run against Supabase or a local research database.

## 3. Problem statement
Using the system needs a browser, a running dev server, Docker commands and
env files. A researcher without an engineering background cannot start workers
or inspect local data.

## 4. Current implementation (verified)
- Website: Next.js 16, React 19, server-rendered; reads Supabase through
  `web/src/lib/db/client.ts`. It also supports a local SQLite source
  (`AMR_DATA_SOURCE`, `AMR_SQLITE_PATH`, `better-sqlite3` dev dependency).
- Python pipeline and workers run via CLI and Docker.
- Windows host with Docker Desktop and WSL2 in use. Nothing desktop-specific exists.

## 5. Proposed requirements
A desktop shell that starts the UI, manages local workers, and connects to
cloud or local data, with safe defaults.

## 6. Goals
One-click install; run the UI offline against local data; start and stop local
workers; show status.

## 7. Non-goals
Rewriting the UI; new scientific features; mobile.

## 8. Target users
Researchers and mentors reviewing results; the operator running local workers.

## 9. User stories
- Open the app and browse medicines without a terminal.
- Switch between cloud and local data.
- Start a local worker and see progress.

## 10. Functional requirements
1. Launch the UI inside the app.
2. Select data source (Supabase or local SQLite); never mix them silently.
3. Manage workers (needs PRD-002 semantics).
4. Store credentials in the OS credential store.
5. Check for and apply updates.

## 11. Non-functional requirements
Windows first. Start under a few seconds. Offline browsing of local data.
Installer size and update size reported before commitment.

## 12. Architectural considerations (compare; do not commit)
| Approach | For | Against |
| --- | --- | --- |
| Electron + bundled Next server | Reuses the site unchanged; mature | Large install, bundles Node |
| Tauri + local Next sidecar | Small shell | Needs a Node sidecar and Rust toolchain |
| Local server + browser tab (tray app) | Smallest change | Not a real standalone app |
| Rewrite UI natively | Native feel | Discards existing UI; high cost |
The Next.js server components and `server-only` imports mean a static export is
not a drop-in option. This must be verified by prototype.

## 13. Dependencies
PRD-002 (worker control), PRD-006 (credential storage). Python engine packaging
(embedded interpreter or Docker) is unresolved.

## 14. Security considerations
No service-role key shipped in the app. Code signing. Signed updates. Local
database file permissions. Never expose the operator token in the UI bundle.

## 15. Risks and limitations
Shipping Python, RDKit and Vina is large and platform-specific. GPU support
varies by driver. Update channel needs hosting. Unsigned installers trigger
OS warnings.

## 16. Acceptance criteria
Fresh Windows machine installs and opens the app; browsing works offline with a
local database; a worker starts and stops from the UI; no credential is stored
in plain text.

## 17. Testing requirements
Clean-VM install test; offline test; update test; credential-store test.

## 18. Implementation milestones
1. Feasibility prototype of two approaches. 2. Choose. 3. Shell + data-source
switch. 4. Worker management. 5. Installer, signing, updates.

## 19. Open questions
Windows only? Who signs releases? Embed Python or require Docker? Is Supabase
access allowed for every user?

## 20. Estimated complexity
High.

## 21. Dependencies on other PRDs
PRD-002, PRD-004, PRD-006.

## Cross-references (added 2026-12-14)
- AMR Studio must accommodate governed CPU and GPU resource visibility without choosing a docking engine; see PRD-011 section 14 and PRD-010.
- Long-term direction: PRD-010 (Future Vision and Platform Expansion).
