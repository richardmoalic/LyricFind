# chore/bootstrap-config — task list

## Scope

Bootstrap LyricFind configuration and documentation on top of the initial
`main` repository-setup commit:

- Move the PRD into `docs/`.
- Add the `AGENTS.md` operating guide and commit the accepted ADRs.
- Add `lefthook`, `typos`, and `cocogitto` configuration.

Out of scope: application runtime scaffold (`src/`), the `mise` tool substrate,
CI workflow files, and package dependencies.

## Tasks

- [x] Create branch from `main`
- [x] Move `PRD.md` to `docs/PRD.md` and fix relative links
- [x] Add `AGENTS.md`
- [x] Commit `.agent/decisions/` (ADRs 0001–0006 and index)
- [x] Add `_typos.toml`, `cog.toml`, and `lefthook.yaml`
- [x] Install lefthook hooks locally
- [x] Run local checks (`typos`, `cog`, staged `gitleaks`)
- [x] Commit with conventional commits

## Checks

Passing locally:

- `typos --config _typos.toml`
- `cog verify` on each commit message
- `lefthook run pre-commit`
- `git diff --check`

## Follow-ups

- Bootstrap the `mise` tool substrate (`bin/mise`, `mise.toml`, `mise.lock`)
  and migrate lefthook commands to `./bin/mise run <task>` (ADR-0006).
- Add the `ci-gates` entry workflow (`.github/workflows/ci.yml`, ADR-0001).

## History snapshot

- Base: `main` at `b049bf3` (`chore: bootstrap repository setup`)
- Branch: `chore/bootstrap-config`
- Commits:
  - `55e6b4a` `docs: move PRD into docs and add ADRs`
  - `6d2f33c` `chore: add lefthook, typos, and cocogitto config`
- Status: docs and config committed; AGENTS.md and branch plan committing
  next; push pending; no PR opened yet.
