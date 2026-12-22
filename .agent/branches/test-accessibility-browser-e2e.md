# test/accessibility-browser-e2e — task list

## Scope

Expand browser-level quality coverage:

- Add automated WCAG 2.1 AA checks with `@axe-core/playwright` across the
  idle, suggestions, loading, success, and error states.
- Run Playwright across Chromium, Firefox, WebKit, mobile Chrome, and mobile
  Safari projects.
- Update the consumer-owned `e2e` workflow to install all required browsers.
- Document the decision in ADR-0013 and update AGENTS.md, PRD, and the ADR
  index.

Out of scope:

- `ci-gates` changes.
- Mutation-scope expansion or CI dependency caching.
- Product changes beyond defects required to pass accessibility checks.

## Tasks

- [x] Create branch from `main`
- [x] Add `@axe-core/playwright` and accessibility E2E coverage
- [x] Add cross-browser and mobile Playwright projects
- [x] Update `e2e` workflow and documentation
- [x] Run all gates and workflow policy checks
- [x] Commit and push branch

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — passed (12 files, 124 tests; 97.87%
  statements, 97.11% branches, 100% functions, 97.84% lines)
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] `./bin/mise run ci:e2e` — passed (80 tests across chromium, firefox,
  webkit, mobile-chrome, and mobile-safari; 42.3s)
- [x] `./bin/mise run lint:typos` — passed
- [x] `contract-check.sh` — passed (`ci:build`, `ci:test`)
- [x] `actionlint` on `ci.yml`, `e2e.yml`, `mutation.yml` — passed
- [x] `pin-lint.sh` / `remote-exec-lint.sh` — passed
- [x] `secret-scan` — passed
- [x] `git diff --check` — passed
- [x] PR #12 CI — passed (quality, build, scan, secret-scan; e2e 1m59s)

## Follow-ups

- Evaluate pnpm/Playwright caching after collecting CI timings.
- Expand mutation scope after the initial baseline stabilizes.

## History snapshot

- Base: `main` at `ec96efb` (`test: add scheduled mutation testing (#11)`)
- Branch: `test/accessibility-browser-e2e`
- Commits on branch: `test: automate accessibility and cross-browser e2e`,
  `docs: record accessibility e2e CI results`
- Status: CI green, ready for review
