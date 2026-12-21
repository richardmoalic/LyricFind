# fix/error-boundary-retry — task list

## Scope

Implement Recommended sequencing task 4: error-boundary reset and retry
affordance.

- Add an optional retry action to `ErrorFallback`; render a `Try again` button
  only when a retry/reset callback is supplied.
- Add a `QueryErrorBoundary` wrapper that resets on `artistName`/`trackName`
  changes and exposes `resetErrorBoundary` through the fallback retry button.
- For `/v1` query failures, wire `Try again` to TanStack Query `refetch` when
  the classified error is retryable; keep automatic retry disabled
  (`retry: false`).
- Preserve existing error copy and non-retryable behavior (`No lyrics found`,
  validation failures, etc.).
- Add unit/component and Playwright coverage for query retry and render-error
  boundary reset.
- Record the decision in ADR-0010 and update related docs.

Out of scope for this branch:

- Automatic retry/backoff or provider fallback.
- Suggestion retry UI.
- Global error reporting or logging.
- Changing error copy or image URL validation.

## Tasks

- [x] Create branch from `main`
- [x] Add optional retry action to `ErrorFallback`
- [x] Add resettable `QueryErrorBoundary`
- [x] Wire query retry and boundary reset keys
- [x] Add unit, App, and Playwright regression coverage
- [x] Add ADR-0010 and update related documentation
- [x] Run all gates
- [x] Commit and push branch (no PR yet)

## Checks

- `pnpm run typecheck` (`tsc --noEmit`) — passed
- `pnpm run lint` (`eslint . --max-warnings=0`) — passed
- `pnpm test -- --run` — passed (12 files, 104 tests)
- `pnpm run test:coverage` — passed (92.9% statements, 89.71% branches)
- `pnpm run build` — passed (Vite 8.4.4, 89 modules)
- `pnpm exec playwright test` — passed (10 tests)
- `typos --config _typos.toml` — passed
- `./bin/mise run ci:build`, `ci:test`, `ci:lint` — passed
- `git diff --check` — passed

## Follow-ups

- None for the recommended sequencing plan; this is the final task.
- Optional future work: automatic retry/backoff, suggestion retry UI, provider
  fallback, and error reporting.

## History snapshot

- Base: `main` at `c82e86f` (`fix: validate suggestion image URL schemes (#7)`)
- Branch: `fix/error-boundary-retry`
- Commits on branch:
  - `fix: add error-boundary reset and retry affordance`
  - `docs: record error-boundary reset and retry decision`
- Status: task 4 implemented; all gates green locally; branch pushed without a
  pull request.
