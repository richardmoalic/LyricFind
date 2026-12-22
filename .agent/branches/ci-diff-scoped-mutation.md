# ci/diff-scoped-mutation — task list

## Scope

Add diff-scoped mutation testing for pull requests while keeping full mutation
passes for scheduled and manual runs:

- Add a `pull_request` trigger to the consumer mutation workflow with full
  history checkout and PR-only concurrency cancellation.
- Compute changed new-file line ranges from `git diff` against the PR base,
  filter to the `mutate` globs in `stryker.config.json`, merge ranges, and pass
  them to Stryker as `--mutate` ranges.
- Skip Stryker when no mutation-scoped lines changed.
- Keep scheduled/manual runs on the full forced `ci:mutation` pass.
- Add script/task wiring and unit tests for diff-scope calculation.
- Document the change in ADR-0015 and update project docs.

Out of scope:

- Changing mutation scope globs, thresholds, `ci-gates`, or branch protection.
- Expanding mutation scope or resolving existing Stryker survivors.
- Unrelated workflow changes.

## Tasks

- [x] Create branch from `main`
- [x] Add diff-scope script and unit tests
- [x] Add mutation workflow trigger/conditions and task wiring
- [x] Add ADR-0015 and update ADR-0012/index/project docs
- [x] Run local gates, workflow policy checks, and mutation diff validation
- [x] Commit, push, open PR, and verify CI

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — passed (13 files, 134 tests;
  97.87% statements, 97.11% branches, 100% functions, 97.84% lines)
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] `./bin/mise run ci:e2e` — passed (80 tests across five projects, 46.3s)
- [x] `actionlint` on all workflows — passed
- [x] `pin-lint.sh` / `remote-exec-lint.sh` / `contract-check.sh` — passed
- [x] `./bin/mise run lint:typos` — passed
- [x] `git diff --check` — passed
- [x] Diff-scoped mutation skip path — passed (`MUTATION_BASE_REF=HEAD`
  skipped with "No mutation-scoped lines changed")
- [x] Diff-scoped mutation actual Stryker invocation — passed on historical
  `0f9e351^` diff (2 in-scope files, 9 mutants, 88.89% below break 90 exits 1
  as expected) and on a temporary `handleSearch.ts` line change (1 mutant,
  100% exits 0); isolated incremental file left no temp artifacts
- [x] PR #14 CI — mutation workflow passed in 14s via diff-scope skip path;
  quality, secret-scan, build, scan, Trivy, and e2e (80 tests across five
  projects) passed

## Follow-ups

- Expand mutation scope after the baseline is stable.
- Investigate remaining Stryker survivors.
- Consider making the PR mutation check required branch protection once stable.

## History snapshot

- Base: `main` at `c29d68d` (`ci: cache Playwright browsers in e2e workflow (#13)`)
- Branch: `ci/diff-scoped-mutation`
- Commits on branch: `ci: scope mutation testing to pull request diffs`,
  `docs: record diff-scoped mutation PR validation`
- PR: #14 (`ci: scope mutation testing to pull request diffs`)
- Validation: local gates green; PR #14 CI checks green (mutation skip path
  14s)
- Status: ready to merge
