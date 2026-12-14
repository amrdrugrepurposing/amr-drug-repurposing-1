# Coding standards

Short, enforced where possible. When in doubt, follow the surrounding code.

## Scientific integrity (non-negotiable)
The six rules in `CLAUDE.md`. In code: use `formatProbability()`,
`assertHonestLabel()`, `matchModelledPathogen()` and `mayShowProbability()` from
`web/src/lib/science.ts`; never hand-format a probability. A missing value is a
dash, never zero. Never hard-code a statistic: read it live.

## Python (`src/`, `scripts/`, `tests/`)
- Python 3.11+. `from __future__ import annotations`; type-hint public functions.
- Dependencies are pinned in `pyproject.toml`; worker images pin their own in
  `docker/*/requirements.txt`. The ML libraries must match
  `src/updater/model_manifest.json`.
- Configuration comes from `configs/*.yaml` and environment variables
  (`docs/engineering/ENVIRONMENT_VARIABLES.md`); no hard-coded URLs or secrets.
- Log through `src/logging_utils.py`; do not `print` in library code.
- `src/` never imports from `web/` or `scripts/`.
- Do not change a scientific algorithm as part of a refactor.
- Tests use temporary SQLite or fakes; never a production connection.

## TypeScript (`web/`)
- Read `web/AGENTS.md` first: this Next.js version differs from older ones. Check
  `node_modules/next/dist/docs/` before using an API.
- Server by default. Add `"use client"` only where interactivity needs it.
- Database access only through `web/src/lib/db/client.ts` (one client); queries
  in `web/src/lib/queries/`. Server-only modules import `server-only`.
- Nothing secret in `NEXT_PUBLIC_*`.
- No `any` without a comment saying why.
- Run `npx tsc --noEmit`, `npm run lint`, `npm run test:science` before pushing.

## Database
- Never edit an applied migration; add the next number.
- Never `SET` a session variable through the transaction pooler.
- Read paths do not write.

## Docker
- Workers only. Credentials at run time, never in an image or build arg.
- Pin base image tags and binary checksums.
- Keep the build context minimal (`.dockerignore`).

## Git
- Branch from `master`; small, focused commits; never commit an env file.
- `git diff --cached` before every commit; check for secrets and large binaries.
- Do not push to `master` without review: merging deploys the website.

## Documentation
One authoritative document per subject under `docs/`. Update the codebase map
when a file is added or removed. No credentials anywhere.
