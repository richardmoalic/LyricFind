# fix/remove-deprecated-baseurl — task list

## Scope

- Remove the deprecated `baseUrl` compiler option from `tsconfig.json`.
- Keep the `@/*` path alias resolving from the repository root via `paths`.
- Do not create a v1 release/tag or change application behavior.

## Tasks

- [x] Remove deprecated `baseUrl` from `tsconfig.json` (and use `./src/*` path target required without `baseUrl`)
- [x] Run relevant gates
- [ ] Commit, push, open PR, and verify CI

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — 16 files, 157 tests passed
- [x] `pnpm run build` — passed
- [x] `./bin/mise run lint:typos` — passed

## Follow-ups

- PR requires one approving review under current `main` branch protection.

## History snapshot

- Base: `main` at `5d7cc4e` (`docs: record merged responsive and mutation PRs (#17)`)
- Branch: `fix/remove-deprecated-baseurl`
- Commits on branch: pending
- Status: implementation and local gates complete; commit/PR pending; no v1 release created
