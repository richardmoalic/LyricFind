# ADR-0012: Add scheduled mutation testing with StrykerJS

- Status: Accepted
- Date: 2026-12-22
- Amended by: ADR-0015, ADR-0017
- Related: ADR-0006, ADR-0011

## Context

Line and branch coverage thresholds in `ci:test` catch untested code paths, but
they do not prove that tests assert the right behavior. Mutation testing
provides a stronger signal by introducing small behavior changes and checking
whether the test suite detects them. The test-strategy review prioritized
mutation testing after coverage thresholds were enforced and the known branch
gaps were closed.

## Decision

1. Add `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` as
   lockfile-pinned dev dependencies.
2. Add `stryker.config.json` using the Vitest runner with the `vitest` plugin,
   `perTest` coverage analysis, incremental results, and HTML/JSON reports.
   Initially mutate only `src/utils/**/*.ts` and
   `src/components/Query/**/*.tsx`.
3. Run a baseline across 392 mutants. The first run measured 91.58%. After
   closing clear gaps in suggestion parsing, abort handling, error defaults,
   blank lyrics, and empty artist input, the suite has 124 tests. The forced
   full pass measured 94.64% (351 killed, 20 timed out, 21 survived, 0
   no-coverage, 0 errors); an incremental pass measured 93.62% due to timeout
   classification variance.
4. Set Stryker thresholds to high 95, low 92, and break 90 so the current
   baseline passes while a meaningful regression fails the scheduled run.
5. Provide `pnpm run test:mutation` (incremental) and
   `pnpm run test:mutation:full` (forced), with the corresponding
   `mise run mutation` and `mise run ci:mutation` tasks.
6. Add `.github/workflows/mutation.yml` triggered nightly and by manual
   `workflow_dispatch`. It runs `./bin/mise run ci:mutation` and uploads the
   mutation report as an artifact. It does not block pull requests initially.
7. Do not modify `ci-gates`; mutation testing is a consumer-owned workflow.

## Rationale

- Mutation testing complements coverage by checking assertion strength rather
  than relying on execution alone.
- The scoped initial run stays practical (~7 minutes full locally; incremental
  reruns are faster) while focusing on pure utilities and the query/error path.
- A scheduled workflow avoids slowing every pull request while still surfacing
  assertion regressions and producing an inspectable report.
- Keeping reports and temporary files ignored in the repository prevents
  generated artifacts from being committed.

## Consequences

- Positive: nightly signal for test effectiveness, actionable HTML/JSON reports,
  and incremental local runs.
- Negative: the full run is CPU-heavy and currently reports some equivalent or
  static survivors; thresholds are intentionally conservative while the scope
  stabilizes.
- Follow-ups: investigate remaining survivors, expand mutation scope after the
  baseline is stable, and keep accessibility automation, cross-browser/mobile
  E2E, and CI caching as separate follow-ups.
- Out of scope: blocking pull requests on mutation score, changing `ci-gates`,
  and mutating UI-only components outside the initial scope.

## Amendments

- ADR-0015 (2026-12-22): pull requests now run diff-scoped mutation testing on
  changed lines, while scheduled/manual runs remain the full-scope pass.
  Required branch-protection checks are unchanged.
- ADR-0017 (2026-12-22): expanded mutation scope to all component TypeScript
  under `src/components/**` in addition to `src/utils/**`, closed survivor gaps
  in tests and redundant code, and retained thresholds (95/92/90) unchanged.
