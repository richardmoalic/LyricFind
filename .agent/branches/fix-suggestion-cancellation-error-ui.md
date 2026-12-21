# fix/suggestion-cancellation-error-ui — task list

## Scope

Implement Recommended sequencing task 2: suggestion cancellation and suggestion
error UI.

- Forward TanStack Query's `AbortSignal` from `useSuggestions` into
  `fetchSuggestions` and `fetch`, cancelling stale in-flight `/suggest` requests
  when the debounced term changes/clears or the component unmounts.
- Preserve cancellation as `ApiError` kind `aborted` (ADR-0007) and suppress
  cancelled requests from user-facing error UI.
- Return `{ suggestions, error }` from `useSuggestions`, filtering out abort
  errors and stale-term errors.
- Render an accessible suggestion error alert (`role="alert"`) in `SearchBar`
  with the curated `Failed to fetch suggestions` message, without blocking
  direct two-field lookup.
- Add unit/component and Playwright regression coverage.
- Record the decision in ADR-0008 and update related docs.

Out of scope for this branch (follow-ups):

- Untrusted image URL scheme validation (task 3).
- Error-boundary reset and retry affordance (task 4).
- Suggestion retry button or `/v1` cancellation wiring.

## Tasks

- [x] Create branch from `main`
- [x] Wire cancellation signal through `fetchSuggestions` and `useSuggestions`
- [x] Expose suggestion error state and render accessible error UI in `SearchBar`
- [x] Add unit/component and Playwright coverage
- [x] Add ADR-0008 and update related documentation
- [x] Run all gates
- [x] Commit and push branch (no PR yet)

## Checks

- `pnpm run typecheck` (`tsc --noEmit`) — passed
- `pnpm run lint` (`eslint . --max-warnings=0`) — passed
- `pnpm test -- --run` — passed (10 files, 81 tests)
- `pnpm run test:coverage` — passed (92.36% statements, 89.86% branches)
- `pnpm run build` — passed (Vite 8.4.4, 87 modules)
- `pnpm exec playwright test` — passed (8 tests)
- `typos --config _typos.toml` — passed
- `./bin/mise run ci:build`, `ci:test`, `ci:lint` — passed
- `git diff --check` — passed

## Follow-ups

- Recommended sequencing task 3: untrusted image URL scheme validation
  (problem 2).
- Recommended sequencing task 4: error-boundary reset/retry (problem 3).
- Suggestion retry affordance and `/v1` cancellation if requested later.

## History snapshot

- Base: `main` at `fd99fda` (`feat: add centralized API error classification`)
- Branch: `fix/suggestion-cancellation-error-ui`
- Commits on branch:
  - `fix: cancel stale suggestion requests and show errors`
  - `docs: record suggestion cancellation and error decision`
- Status: task 2 implemented; all gates green locally; branch pushed without a
  pull request.
