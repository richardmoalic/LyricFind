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

- Base: `main` at `5d7cc4e` (`docs: record merged responsive and mutation PRs (#17)`)
- Branch: `fix/remove-deprecated-baseurl`
- Commits on branch: `8554ce2` (`fix: remove deprecated baseUrl key from tsconfig`), `9a93a19` (`docs: record baseUrl fix validation`) + review-policy snapshot update
- PR: [#18](https://github.com/richardmoalic/LyricFind/pull/18) — open, awaiting explicit user review before merge
- CI: quality, build, scan, secret-scan, Trivy, e2e, and diff-scoped mutation checks passed
- Status: change complete; branch protection no longer requires an approving-review count; no v1 release created
