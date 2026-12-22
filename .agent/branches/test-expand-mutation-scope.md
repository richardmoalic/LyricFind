# test/expand-mutation-scope — task list

## Scope

Continue mutation-testing follow-ups without weakening gates:

- Investigate full-baseline survivors and timeout/variance noise.
- Strengthen unit/component tests and remove redundant code where mutants are
  equivalent or redundant, without changing user behavior.
- Expand the Stryker mutation scope from utils/Query to include the remaining
  React UI components (`src/components/**/*.{ts,tsx}`).
- Keep thresholds high 95, low 92, break 90 and prove the expanded full pass
  meets them in a clean run.
- Document the scope expansion and survivor findings in an ADR amendment /
  superseding record, project docs, and task history.

Out of scope:

- Creating a v1 release, tag, or GitHub release.
- Changing `ci-gates`, diff-scoped PR behavior, coverage thresholds, or Stryker
  thresholds.
- Automatically making branch-protection checks required (separate repository
  admin follow-up).
- Unrelated refactoring or new product features.

## Tasks

- [x] Review survivor report and classify real gaps vs equivalent mutants
- [x] Add tests/cleanup for survivor gaps
- [x] Expand mutation scope and run clean full pass
- [x] Update ADR/docs/task history
- [x] Run gates and policy checks
- [x] Commit, push, open PR, and verify CI — `86fa248`, PR #16; all checks green

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — 16 files, 157 tests passed; 97.8 statements, 96.95 branches, 100 functions, 97.77 lines
- [x] `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- [x] Clean `./bin/mise run ci:mutation` — 595 mutants, score 97.64% (569 killed, 10 timeout, 14 survived, 2 runtime errors)
- [x] Playwright (`./bin/mise run ci:e2e`) — 80 tests across five projects passed
- [x] `./bin/mise run lint:typos` — passed
- [x] Policy checks (`actionlint`, `pin-lint`, `remote-exec-lint`, `contract-check`, `git diff --check`) — passed

## Follow-ups

- Responsive UI/UX PR remains separate.
- Branch-protection required-check change remains a repository admin
  follow-up after stability.
- v1 release requires completed release checklist and explicit user approval.

## History snapshot

- Base: `main` at `54d79b7` (`ci: scope mutation testing to pull request diffs (#14)`)
- Branch: `test/expand-mutation-scope`
- Commits on branch: `86fa248` (`test: expand mutation scope to components and close survivor gaps`), `11fa38b` (`docs: record mutation expansion PR validation`), `c59bdcd` (`chore: merge main into test/expand-mutation-scope`)
- PR: [#16](https://github.com/richardmoalic/LyricFind/pull/16) — open, awaiting final green CI and merge
- Dependency: responsive UI/UX PR [#15](https://github.com/richardmoalic/LyricFind/pull/15) merged to `main` as `e432ad5`; docs conflicts in `AGENTS.md`, `docs/PRD.md`, and `.agent/decisions/README.md` resolved preserving ADRs 0016 and 0017
- Local gates after merge: typecheck, lint, coverage (16 files/157 tests), and build passed
- Validation history: clean expanded mutation pass 97.64%; earlier remote CI green; final merge-state CI in progress
- Release: no v1 tag/release created; explicit user approval still required
