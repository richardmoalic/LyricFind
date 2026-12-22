# test/coverage-gaps — task list

## Scope

Close the coverage gaps identified in the test-strategy review and add targeted
per-glob thresholds:

- Add SearchBar keyboard/navigation edge-case tests and Query payload/abort
  tests.
- Cover small utility, Suggestion, and error-default gaps.
- Add per-glob Vitest thresholds for `src/utils/**`,
  `src/components/Query/**`, and `src/components/SearchBar/**`.
- Update `jsdom` to `^29.1.1` so `parse5` resolves to the fixed `8.1.1`
  release required by the CI dependency scan.
- Update the PRD/AGENTS gate documentation if the thresholds change.

Out of scope:

- Mutation testing (StrykerJS), accessibility automation, cross-browser E2E,
  and CI caching.
- Refactoring production behavior unless a test exposes a real defect.

## Tasks

- [x] Create branch from `main`
- [x] Add SearchBar keyboard edge-case tests
- [x] Add Query abort/payload tests and utility gaps
- [x] Add per-glob coverage thresholds
- [x] Update `jsdom` to remove the `parse5` HIGH advisory
- [x] Update docs/task list
- [x] Run all gates and workflow policy checks
- [x] Commit and push branch

## Checks

- `pnpm run typecheck` — passed
- `pnpm run lint` — passed
- `pnpm run test:coverage -- --run` — passed (12 files, 114 tests; 97.87%
  statements, 96.7% branches, 100% functions, 97.84% lines; global thresholds
  95/94/98/95 and per-glob floors met)
- `./bin/mise run ci:test` — passed
- `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- `./bin/mise run ci:e2e` — passed (10 Chromium tests)
- `./bin/mise run lint:typos` — passed
- `contract-check.sh` — passed (`ci:build`, `ci:test`)
- `actionlint` on `ci.yml` and `e2e.yml` — passed
- `git diff --check` — passed
- Re-ran coverage/typecheck/lint after the `jsdom` update — passed

## Follow-ups

- Add mutation testing (StrykerJS + Vitest runner).
- Add accessibility automation and cross-browser/mobile E2E coverage.
- Evaluate pnpm/Playwright caching after collecting CI timings.

## History snapshot

- Base: `main` at `33d34f7` (`ci: enforce coverage gate and add e2e workflow (#9)`)
- Branch: `test/coverage-gaps`
- Commits on branch: `test: close coverage gaps and raise thresholds`,
  `security: update jsdom for parse5 advisory`
- Status: implementation complete; all local gates green
