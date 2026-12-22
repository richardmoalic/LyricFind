# ci/playwright-browser-cache — task list

## Scope

Add a narrowly scoped CI cache for Playwright browser binaries after timing
measurement showed browser installation dominated the E2E job:

- Cache `~/.cache/ms-playwright` with `actions/cache` pinned to a full SHA.
- Key the cache by runner OS/architecture plus hashes of `pnpm-lock.yaml` and
  the `e2e` workflow so dependency or browser-list changes invalidate it.
- Keep Playwright system dependency installation on every run.
- Skip browser download/install only on an exact cache hit.
- Document the timing rationale and decision in ADR-0014 and update project docs.

Out of scope:

- Caching pnpm dependencies (measured at ~2s, so not justified).
- Changes to `ci-gates`, mutation workflow caching, or browser coverage.

## Tasks

- [x] Create branch from `main`
- [x] Add pinned `actions/cache` step and split system deps/browser install
- [x] Add ADR-0014 and update AGENTS.md, PRD, ADR index, and task list
- [x] Validate workflow policy checks and local gates
- [x] Commit, open PR, and measure cache hit/miss timings

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — passed (12 files, 124 tests; 97.87%
  statements, 97.11% branches, 100% functions, 97.84% lines)
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] `./bin/mise run ci:e2e` — passed (80 tests across 5 projects, 55.8s)
- [x] `actionlint` on `ci.yml`, `e2e.yml`, `mutation.yml` — passed
- [x] `pin-lint.sh` / `remote-exec-lint.sh` / `contract-check.sh` — passed
- [x] `./bin/mise run lint:typos` — passed
- [x] `git diff --check` — passed
- [x] PR #13 CI — cache-miss E2E passed (2m08s; browser install 17s, cache save
  6s) and cache-hit rerun passed (1m53s; restore 9s, browser install skipped)

## Follow-ups

- Expand mutation scope and investigate remaining Stryker survivors.

## History snapshot

- Base: `main` at `1edd76b` (`test: automate accessibility and cross-browser e2e (#12)`)
- Branch: `ci/playwright-browser-cache`
- Commits on branch: `ci: cache Playwright browsers in e2e workflow`,
  `docs: record Playwright cache timings`
- Status: CI cache hit/miss validated, ready for review
