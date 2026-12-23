# fix/remove-deprecated-baseurl — task list

## Scope

- Remove the deprecated `baseUrl` compiler option from `tsconfig.json`.
- Keep the `@/*` path alias resolving from the repository root via `paths`.
- Do not create a v1 release/tag or change application behavior.

## Tasks

- [x] Remove deprecated `baseUrl` from `tsconfig.json` (and use `./src/*` path target required without `baseUrl`)
- [x] Run relevant gates
- [x] Commit, push, open PR, and verify CI

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — 16 files, 157 tests passed
- [x] `pnpm run build` — passed
- [x] `./bin/mise run lint:typos` — passed

## Follow-ups

- PR #18 remains open for explicit user review before merge under the
  solo-project policy (documented in PR #19).

## History snapshot

- Base: `main` at `5d7cc4e` (`docs: record merged responsive and mutation PRs (#17)`), refreshed with `main` at `5bf1588` (`docs: document solo-project review before merge policy (#19)`) via merge commit `8c2e12b`
- Branch: `fix/remove-deprecated-baseurl`
- Commits on branch: `8554ce2` (`fix: remove deprecated baseUrl key from tsconfig`), `9a93a19` (`docs: record baseUrl fix validation`), `13b55d3` (`docs: note explicit user review for baseUrl PR`), `8c2e12b` (`chore: merge main into fix/remove-deprecated-baseurl`) + snapshot refresh
- PR: [#18](https://github.com/richardmoalic/LyricFind/pull/18) — reopened and awaiting explicit user review before merge
- CI: quality, build, scan, secret-scan, Trivy, e2e, and diff-scoped mutation checks passed on the refreshed head; snapshot refresh reruns checks
- Status: change complete; branch protection requires no approving-review count, and explicit user review is required by policy before merge; no v1 release created
