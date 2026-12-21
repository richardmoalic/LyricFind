# chore/bootstrap-tooling — task list

## Scope

Bootstrap the `mise` tool substrate and the `ci-gates` entry workflow on top of
`main`, together with the application needed for the consumer gates to run:

- Commit the `bin/mise` wrapper, `mise.toml`, and `mise.lock` (ADR-0006).
- Delegate every lefthook command to `./bin/mise run <task>`.
- Add the thin `ci-gates` non-container entry workflow (ADR-0001).
- Install locked app dependencies in the `ci:*` tasks before lint/build/test.
- Include the app scaffold, source, and tests from `feat/app-implementation`
  so PR #2 can exercise real consumer gates instead of an empty workspace.

Out of scope: Playwright e2e in CI, release publishing, and container image
pipelines.

## Tasks

- [x] Create branch from `chore/bootstrap-config`
- [x] Add committed `bin/mise` wrapper
- [x] Add `mise.toml` with ci-gates baseline, Node/pnpm pins, and tasks
- [x] Generate and commit `mise.lock`
- [x] Delegate lefthook commands to `./bin/mise run`
- [x] Add `.github/workflows/ci.yml`
- [x] Include app scaffold, source, and tests for PR #2 validation
- [x] Add `deps` task and wire it into `ci:build`, `ci:test`, and `ci:lint`
- [x] Run local checks

## Checks

- `./bin/mise lock --check` — passed (23 tools, 92 platform entries)
- `./bin/mise run ci:lint` — passed
- `./bin/mise run ci:build` — passed
- `./bin/mise run ci:test` — passed (8 files, 39 tests)
- `./bin/mise run lint:typos` — passed
- `bash scripts/pin-lint.sh .` (ci-gates v1) — passed
- `bash scripts/remote-exec-lint.sh .` — passed
- `bash scripts/contract-check.sh .` — passed (`ci:build`, `ci:test`)
- `actionlint` — passed
- `git diff --check` — passed

## Follow-ups

- Rebase or close `feat/app-implementation` after PR #2 merges.
- Run Playwright e2e separately (not part of the non-container CI contract).

## History snapshot

- Base: `main` at `b371e6a` (`chore: bootstrap project docs, ADRs, and git hooks`)
- Branch: `chore/bootstrap-tooling`
- Commits include the tooling bootstrap, app scaffold/source/tests, and the
  `ci: install locked dependencies before app checks` fix.
- Status: PR #2 open against `main`; branch contains app commits so
  `ci-gates` can run real consumer lint/build/test gates.
