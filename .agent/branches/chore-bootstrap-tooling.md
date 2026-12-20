# chore/bootstrap-tooling — task list

## Scope

Bootstrap the `mise` tool substrate and the `ci-gates` entry workflow on top of
`chore/bootstrap-config`:

- Commit the `bin/mise` wrapper, `mise.toml`, and `mise.lock` (ADR-0006).
- Delegate every lefthook command to `./bin/mise run <task>`.
- Add the thin `ci-gates` non-container entry workflow (ADR-0001).

Out of scope: application runtime scaffold (`src/`, `package.json`) and
dependencies, which land on the next branch.

## Tasks

- [x] Create branch from `chore/bootstrap-config`
- [x] Add committed `bin/mise` wrapper
- [x] Add `mise.toml` with ci-gates baseline, Node/pnpm pins, and tasks
- [x] Generate and commit `mise.lock`
- [x] Delegate lefthook commands to `./bin/mise run`
- [x] Add `.github/workflows/ci.yml`
- [x] Run local checks (`./bin/mise lock --check`, `actionlint`, `pin-lint`,
      `typos`, staged `gitleaks`, `cog verify`)
- [x] Commit and push

## Checks

- `./bin/mise lock --check` — passed (23 tools, 92 platform entries)
- `typos --config _typos.toml` — passed
- `bash scripts/pin-lint.sh .` (ci-gates v1) — passed
- `bash scripts/remote-exec-lint.sh .` — passed
- `bash scripts/contract-check.sh .` — passed (`ci:build`, `ci:test`)
- `actionlint` — passed
- `git diff --check` — passed
- `./bin/mise install --locked` — passed (23/23 tools installed)
- `./bin/mise run lint:typos` — passed
- `./bin/mise run secret-scan -- --staged` — passed
- `lefthook run pre-commit` — runs on commit
- `git diff --check` — passed

## Follow-ups

- Add `package.json`, source, and tests for the app implementation.

## History snapshot

- Base: `chore/bootstrap-config` at `3518ff3`
- Branch: `chore/bootstrap-tooling`
- Commit: `chore: bootstrap mise tooling and ci workflow`
- Status: pushed to `origin/chore/bootstrap-tooling`; next branch adds the app
  scaffold and tests.
