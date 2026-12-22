# feat/responsive-ui-ux — task list

## Scope

Finish the responsive UI/UX baseline required before a v1 release:

- Improve mobile layout behavior: safe-area-aware page padding, dynamic viewport
  height, constrained suggestion dropdown height, and grouped form spacing.
- Increase touch targets to at least 44 px for inputs, search, retry, and
  suggestion options.
- Restrict hover-only affordances to hover-capable devices and strengthen
  active/focus feedback for touch and keyboard use.
- Add explicit placeholder contrast and mobile browser theme metadata.
- Extend Playwright coverage for horizontal overflow across responsive states
  and touch-target sizing across all browser/mobile projects.
- Update project docs and leave the v1 release checklist unchecked pending user
  approval and final release verification.

Out of scope:

- Creating a v1 release, tag, or GitHub release.
- Product scope changes or new search features.
- Changing `ci-gates`, coverage thresholds, or mutation thresholds.
- Unrelated refactoring.

## Tasks

- [x] Add responsive CSS, metadata, and touch-target improvements
- [x] Add Playwright responsive and touch-target coverage
- [x] Update PRD/task documentation
- [x] Run gates, workflow checks, and cross-browser E2E
- [x] Commit, push, open PR, and verify CI

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — passed (13 files, 134 tests;
  97.87% statements, 97.11% branches, 100% functions, 97.84% lines)
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] `./bin/mise run ci:e2e` — passed (90 tests across five projects,
  149.19s); new responsive spec passes 10 tests across Chromium, Firefox,
  WebKit, Pixel 7, and iPhone 13
- [x] `actionlint .github/workflows/*.yml` — passed
- [x] `pin-lint.sh` (via mise exec), `remote-exec-lint.sh`, and
  `contract-check.sh` — passed
- [x] `./bin/mise run lint:typos` — passed
- [x] `git diff --check` — passed

## Follow-ups

- Mutation scope expansion delivered separately in PR #16 (`6690a9f`).
- Release criteria sign-off and v1 release only after explicit user permission.

## History snapshot

- Base: `main` at `54d79b7` (`ci: scope mutation testing to pull request diffs (#14)`)
- Branch: `feat/responsive-ui-ux`
- Commits on branch: `feat: polish responsive UI and touch targets`
- PR: #15 (`feat: polish responsive UI and touch targets`) — reviewed and merged
- Merge: squash-merged to `main` as `e432ad5`; remote branch deleted;
  post-merge `ci` and `e2e` workflows passed
- Validation: local gates green; PR #15 CI checks green (quality, secret-scan,
  build, scan, Trivy, e2e 1m42s, mutation 16s via diff-scope skip path)
- Status: merged; no v1 release created
