# feat/app-implementation — task list

## Scope

Implement the LyricFind v1 app on top of `chore/bootstrap-tooling` per
`docs/PRD.md` and ADRs 0002/0005:

- Vite + React 19 + strict TypeScript scaffold, aliases, ESLint flat config,
  Vitest/jsdom setup, Playwright config, and pnpm lockfile.
- Search form with labelled inputs, trim validation, and clearing on valid
  submit (FR-1, FR-2, FR-4).
- Debounced `/suggest/{term}` dropdown with defensive parsing, keyboard
  navigation, Escape handling, and Artist/Song prefill (FR-3).
- `/v1/{artist}/{title}` query with `["trackLyrics", artist, song]` key,
  `encodeURIComponent`, loading spinner, lyrics/cover rendering, specific error
  messages, error recovery, and caching (FR-5–FR-10).
- Unit/component tests for utilities, components, and App integration plus
  Playwright e2e coverage with deterministic network mocks.

Out of scope: preview playback, deep links, favorites/history, backend proxy,
and PR creation/merge.

## Tasks

- [x] Create branch from `chore/bootstrap-tooling`
- [x] Add app manifest, configs, source, styles, and tests
- [x] Verify `pnpm install --frozen-lockfile`, typecheck, lint, unit tests,
      coverage, build, and Playwright e2e
- [x] Commit app scaffold, source, tests, and branch plan
- [x] Push branch
- [x] Refresh history snapshot and report status

## Checks

- `pnpm install --frozen-lockfile --offline --ignore-scripts` — passed
- `pnpm run typecheck` (`tsc --noEmit`) — passed
- `pnpm run lint` (`eslint . --max-warnings=0`) — passed
- `pnpm test -- --run` — passed (8 files, 39 tests)
- `pnpm run test:coverage` — passed (89.69% statements, 84.24% branches)
- `pnpm run build` — passed (Vite 8.4.4, 84 modules)
- `pnpm exec playwright test` — passed (7 tests, including 320 px smoke)
- `./bin/mise run ci:build` — passed
- `./bin/mise run ci:test` — passed
- `./bin/mise run ci:lint` — passed
- `./bin/mise run lint:typos` — passed
- `./bin/mise lock --check` — passed (23 tools, 92 platform entries)
- `bash /tmp/opencode/ci-gates-ref/scripts/pin-lint.sh .` (with `yq` on
  `PATH`) — passed
- `bash /tmp/opencode/ci-gates-ref/scripts/remote-exec-lint.sh .` — passed
- `bash /tmp/opencode/ci-gates-ref/scripts/contract-check.sh .` — passed
- `actionlint` — passed
- `git diff --check` — passed

## Follow-ups

- Open PRs/merge branches when requested.
- On a fresh machine without Playwright's Chromium 1260 cache, run
  `pnpm exec playwright install chromium` before `pnpm exec playwright test`.
- Add Renovate or Dependabot only if requested.

## History snapshot

- Base: `main` at `e22a8de` (`chore: bootstrap mise tooling and app CI validation`)
- Branch: `feat/app-implementation`
- Implementation commits merged into `main` via PR #2:
  - `build: scaffold Vite React TypeScript app`
  - `feat: implement lyrics search with suggestions and query states`
  - `test: add unit and Playwright coverage for lyrics flows`
- This branch was rebased onto `main` and retains the branch record only.
- Status: app implementation merged; all app gates green locally. Playwright
  1.66.1 expects Chromium revision 1260; this machine's cached 1255 build was
  linked locally for the e2e run.
