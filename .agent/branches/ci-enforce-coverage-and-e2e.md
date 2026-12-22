# ci/enforce-coverage-and-e2e — task list

## Scope

Enforce the test strategy gates in LyricFind without changing `ci-gates`:

- Run coverage in `ci:test` via `test:coverage` and enforce global Vitest
  coverage thresholds.
- Add a consumer-owned Playwright E2E workflow, separate from `ci:test`, that
  installs locked tools and dependencies, installs Chromium, runs the E2E
  suite, and uploads traces/reports on failure.
- Record the CI/test-gate decision and align PRD/AGENTS documentation.

Out of scope:

- Changes to the shared `ci-gates` reusable pipeline.
- Mutation testing, per-file coverage thresholds, accessibility checks, and
  cross-browser E2E (tracked as follow-ups).
- CI caching until timing data justifies cache keys.

## Tasks

- [x] Create branch from `main`
- [x] Add coverage thresholds to Vitest configuration
- [x] Update `ci:test` to run coverage
- [x] Add consumer-owned E2E workflow and `ci:e2e` task
- [x] Add Playwright HTML reporting and CI flaky-test detection
- [x] Add ADR-0011 and update PRD/AGENTS/ADR index
- [x] Run local gates and workflow linters
- [x] Update task-list checks and history snapshot

## Checks

- `pnpm run typecheck` — passed
- `pnpm run lint` — passed
- `pnpm run test:coverage -- --run` — passed (12 files, 104 tests; 92.9%
  statements, 89.71% branches, 98.07% functions, 92.83% lines; thresholds
  90/85/95/90 met)
- `./bin/mise run ci:test` — passed (coverage gate enforced)
- `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- `pnpm exec playwright test` — passed (10 Chromium tests)
- `./bin/mise run ci:e2e` — passed (10 Chromium tests)
- `./bin/mise run lint:typos` — passed
- `pin-lint.sh` — passed
- `remote-exec-lint.sh` — passed
- `contract-check.sh` — passed (`ci:build`, `ci:test`)
- `actionlint` on `ci.yml` and `e2e.yml` — passed
- `git diff --check` — passed

## Follow-ups

- Add SearchBar/Query branch-gap tests and per-glob coverage thresholds.
- Add mutation testing (StrykerJS + Vitest runner).
- Add accessibility automation and cross-browser/mobile E2E coverage.
- Evaluate pnpm/Playwright caching after collecting CI timings.

## History snapshot

- Base: `main` at `0f9e351` (`fix: add error-boundary reset and retry affordance (#8)`)
- Branch: `ci/enforce-coverage-and-e2e`
- Commits on branch: `ci: enforce coverage gate and add e2e workflow`
- Status: implementation complete; all local gates green
