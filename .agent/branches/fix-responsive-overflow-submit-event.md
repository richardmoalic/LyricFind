# fix/responsive-overflow-submit-event — task list

## Scope

- Fix horizontal overflow on viewports narrower than 320 px: remove the
  `min-width: 320px` forced on `body` so the page shrinks with the viewport
  instead of overflowing (no bottom bar / horizontal scrollbar below 320 px).
- Replace deprecated React `FormEvent` with `SubmitEvent` in `SearchBar.tsx`
  (`@types/react` ^19 marks `FormEvent`/`FormEventHandler` deprecated).
- Add an e2e regression test for no horizontal overflow below 320 px.
- Do not create a v1 release/tag or change product behavior.

## Tasks

- [x] Remove `min-width: 320px` from `body` in `src/index.css`
- [x] Replace `FormEvent` with `SubmitEvent` in `SearchBar.tsx`
- [x] Add sub-320 px overflow regression test
- [x] Run relevant gates
- [ ] Commit, push, open PR, and verify CI

## Checks

- [x] `pnpm run typecheck` — passed
- [x] `pnpm run lint` — passed
- [x] `pnpm run test:coverage -- --run` — 16 files, 157 tests passed
- [x] `pnpm run build` — passed
- [x] `./bin/mise run lint:typos` — passed
- [x] `pnpm exec playwright test` — 95 passed across 5 projects

## Follow-ups

- PR remains open for explicit user review before merge under the solo-project
  policy; do not self-merge.

## History snapshot

- Base: `main` at `a24c210` (`fix: remove deprecated baseUrl key from tsconfig (#18)`)
- Branch: `fix/responsive-overflow-submit-event`
- Commits on branch: pending
- Status: implementation and local gates complete; commit/PR pending; no v1 release created
