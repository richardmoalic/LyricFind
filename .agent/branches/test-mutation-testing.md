# test/mutation-testing — task list

## Scope

Add a first, non-blocking mutation-testing gate:

- Install `@stryker-mutator/core` and `@stryker-mutator/vitest-runner`.
- Scope mutation initially to `src/utils/**/*.ts` and
  `src/components/Query/**/*.tsx`.
- Configure clear-text, progress, HTML, and JSON reports plus incremental
  runs for local feedback.
- Add a `test:mutation` script, mise tasks, and a scheduled/manual CI workflow.
- Measure the baseline mutation score and set thresholds from that result.
- Document the workflow, thresholds, and remaining follow-ups.

Out of scope:

- Blocking pull requests on mutation testing.
- Accessibility automation, cross-browser/mobile E2E, and CI caching.
- Mutating UI-only components outside the initial scope.

## Tasks

- [x] Create branch from `main`
- [x] Install StrykerJS and Vitest runner
- [x] Add Stryker configuration and ignore rules
- [x] Run baseline and set measured thresholds
- [x] Add scripts, mise tasks, and scheduled CI workflow
- [x] Update ADR/docs and task list
- [x] Run all gates and workflow policy checks
- [x] Commit and push branch

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — passed (12 files, 124 tests; 97.87%
  statements, 97.11% branches, 100% functions, 97.84% lines)
- [x] `./bin/mise run ci:test` — passed
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] `./bin/mise run ci:e2e` — passed (10 Chromium tests)
- [x] `./bin/mise run ci:mutation` — passed full pass in 7m21s at 94.64%
  mutation score (break threshold 90; 351 killed, 20 timed out, 21 survived,
  0 no-coverage, 0 errors)
- [x] `./bin/mise run lint:typos` — passed
- [x] `contract-check.sh` — passed (`ci:build`, `ci:test`)
- [x] `actionlint` on `ci.yml`, `e2e.yml`, `mutation.yml` — passed
- [x] `pin-lint.sh` / `remote-exec-lint.sh` — passed
- [x] `git diff --check` — passed

## Follow-ups

- Add accessibility automation and cross-browser/mobile E2E coverage.
- Evaluate pnpm/Playwright caching after collecting CI timings.
- Expand mutation scope after the initial baseline is stable.

## History snapshot

- Base: `main` at `1157f98` (`test: close coverage gaps and raise thresholds (#10)`)
- Branch: `test/mutation-testing`
- Commits on branch: `test: add scheduled mutation testing`,
  `fix: align mutation thresholds`
- Status: implementation in progress
