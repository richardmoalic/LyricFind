# ADR-0015: Run diff-scoped mutation testing on pull requests

- Status: Accepted
- Date: 2026-12-22
- Amended by: ADR-0017
- Related: ADR-0006, ADR-0011, ADR-0012

## Context

ADR-0012 added scheduled and manual full-scope mutation runs with StrykerJS.
A full pass over 392 mutants takes about 7m21s locally, which is too expensive
to run unchanged for every pull request. Most pull requests touch only a small
number of lines inside the configured mutation scope, so the full pass
provides little additional signal for a PR while delaying feedback.

Stryker's `--mutate` option supports line ranges, but CLI options override the
`mutate` array in `stryker.config.json` rather than intersecting with it.
Passing raw diff paths therefore risks mutating files outside the configured
scope unless the changed files are filtered first.

## Decision

1. Keep scheduled and manual dispatch runs as full-scope forced passes:
   `.github/workflows/mutation.yml` runs `./bin/mise run ci:mutation`
   (`pnpm run test:mutation:full`, i.e. `stryker run --force`).
2. Add a `pull_request` trigger to the mutation workflow. PR runs invoke
   `./bin/mise run ci:mutation:diff` with
   `MUTATION_BASE_REF=${{ github.event.pull_request.base.sha }}`. Checkout uses
   `fetch-depth: 0` and `refs/pull/<number>/head` for PR events so the base and
   PR head history are available and diff line numbers match the checked-out
   files. PR runs use `cancel-in-progress`; scheduled/manual runs are not
   cancelled.
3. Add `scripts/mutationDiffScope.ts` to:
   - run `git diff --unified=0 --no-color --no-ext-diff --diff-filter=ACMRT`
     against `<base>...HEAD`;
   - parse new-file hunk ranges, skipping deletion-only hunks, and merge
     adjacent or overlapping ranges;
   - filter changed paths against the `mutate` globs and negations read from
     `stryker.config.json`;
   - format the result as comma-separated `file:start-end` ranges and invoke
     `pnpm exec stryker run --force --mutate <ranges>`, using an isolated
     temporary `--incrementalFile` so stale full-run incremental results cannot
     leak into the diff-scoped report or threshold check.
4. If no mutation-scoped lines changed, exit 0 without invoking Stryker.
5. Add `pnpm run test:mutation:diff` and `./bin/mise run ci:mutation:diff`.
   The base ref can be supplied with `--base`, `--base=`, or
   `MUTATION_BASE_REF`.
6. Keep `ci-gates`, mutation scope globs, and thresholds unchanged (high 95,
   low 92, break 90). Existing required branch-protection checks are unchanged;
   the scheduled/manual full pass remains the broad mutation gate.

## Rationale

- Changed lines are the useful immediate signal for a PR; nightly/manual full
  runs remain responsible for broad regression detection.
- Reading scope globs from `stryker.config.json` keeps one source of truth and
  prevents `--mutate` from bypassing the configured scope.
- Skipping Stryker when no scope files have changed lines keeps docs-only or
  non-source PRs fast without adding path filters that could miss config
  changes.
- Pure helper functions keep diff parsing, range merging, scope filtering, and
  argument formatting unit-tested without adding dependencies.

## Consequences

- Positive: pull requests get cheap mutation feedback on touched lines while
  scheduled/manual runs retain full-scope coverage and report artifacts.
- Positive: the script exits early with a clear message when a diff does not
  touch the configured mutation scope.
- Negative: the diff-scoped mutation score is computed over the changed-line
  subset only, so a small change can fall below the break threshold even when
  the full-scope baseline is healthy.
- Negative: survivors on untouched lines are surfaced only by scheduled/manual
  full runs; checkout must fetch full history for PR diff calculation.
- Follow-ups: investigate remaining survivors, expand mutation scope after the
  baseline stabilizes, and consider making the PR mutation check a required
  branch-protection check once it has proven stable.

## Amendments

- ADR-0017 (2026-12-22): the mutation scope globs were expanded to include all
  component TypeScript under `src/components/**`; thresholds and the
  diff-scoping mechanism remain unchanged.
