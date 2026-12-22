# ADR-0011: Enforce coverage in `ci:test` and run E2E in consumer CI

- Status: Accepted
- Date: 2026-12-22

## Context

The `ci-gates` non-container pipeline runs the consumer tasks `ci:build`,
`ci:test`, and `ci:lint`, but its build stage only invokes `ci:test`. LyricFind's
`ci:test` ran `pnpm test -- --run` without coverage, and Vitest had no coverage
thresholds, so coverage could regress without failing CI. Playwright was
documented as a gate in the PRD and AGENTS.md but had no CI stage; `ci-gates`
provides no E2E hook.

The current suite covers 12 unit/component files (104 tests) at 92.90%
statements, 89.71% branches, 98.07% functions, and 92.83% lines, plus 10
Chromium E2E tests. The containerless CI contract requires consumer-owned
`ci:*` tasks and forbids copying platform gate scripts into the repository.

## Decision

1. Change the consumer `ci:test` task to run
   `pnpm run test:coverage -- --run`. `ci-gates` continues to invoke only the
   consumer task.
2. Enforce global Vitest coverage thresholds in `vite.config.ts`:
   statements 90, branches 85, functions 95, lines 90. These start below the
   current baseline and will be ratcheted after the known branch gaps are
   closed.
3. Add a separate consumer-owned E2E workflow
   (`.github/workflows/e2e.yml`) triggered on pull requests and pushes to
   `main`. It checks out with `contents: read` and
   `persist-credentials: false`, installs locked tools with
   `./bin/mise install --locked`, installs dependencies with
   `./bin/mise run deps`, installs Chromium via
   `pnpm exec playwright install --with-deps chromium`, and runs
   `./bin/mise run ci:e2e`. On failure it uploads the Playwright report and
   test results as an artifact.
4. Add the consumer `ci:e2e` task (`pnpm run test:e2e`), add the Playwright HTML
   reporter, and enable `failOnFlakyTests` under `CI` so retries cannot hide
   flakiness.
5. Leave the shared `ci-gates` pipeline unchanged. Do not add pnpm or Playwright
   caching until CI timing measurements justify the cache keys.

## Rationale

- Coverage belongs in the existing `ci:test` contract: the shared pipeline
  already invokes that task, so enforcement needs no platform change.
- E2E needs browser installation and failure artifacts that the shared
  non-container pipeline does not provide; a consumer-owned workflow keeps that
  responsibility local without copying gate logic.
- Running existing tests with coverage adds little time (~7s locally) and makes
  the current baseline a real gate instead of a report.
- Locked tools through `bin/mise` preserve the one-source-of-tool-truth rule
  and avoid hardcoding Node/pnpm versions in workflow YAML.
- Uploading reports only on failure avoids artifact noise while keeping
  diagnostics for failed runs.

## Consequences

- Positive: coverage regressions and browser-level regressions fail CI on pull
  requests and `main`; E2E failures leave downloadable traces/reports; the
  `ci-gates` contract and platform versioning remain intact.
- Negative: CI gains a Chromium download/install step and a second workflow
  status check. The global threshold can still hide a regression in one file
  until per-glob thresholds are added.
- Follow-ups: add SearchBar/Query branch tests and per-glob thresholds; add
  mutation testing with StrykerJS; add accessibility automation and
  cross-browser/mobile E2E coverage; measure CI timings before adding caches.
- Out of scope: changing `ci-gates`, release publishing, and container
  pipelines.

## Amendment (2026-12-22)

After closing the SearchBar/Query branch gaps, the thresholds were ratcheted
from the initial 90/85/95/90 baseline to global 95/94/98/95, with per-glob
floors of 100 statements, 95 branches, 100 functions, and 100 lines for
`src/utils/**`, `src/components/Query/**`, and `src/components/SearchBar/**`.
