# feat/api-error-classification — task list

## Scope

Implement Recommended sequencing task 1: a small centralized API error
classification module plus cancellation-safe error handling.

- Add a typed `ApiError` module (`src/utils/errors.ts`) covering HTTP status
  classification, network/parse/missing-data factories, abort detection, and
  curated user-message extraction.
- Route both `/v1` lyrics and `/suggest` fetch/parse failures through the module.
- Preserve existing user-facing copy (PRD FR-8, ADR-0004) and auto-retry
  behavior (`retry: false`, PRD FR-5).
- Keep abort/cancellation errors distinct from generic fetch failures so future
  `AbortSignal` wiring remains cancellation-safe.
- Add ADR-0007 and update related docs (`AGENTS.md`, `docs/PRD.md`, ADR index).

Out of scope for this branch (follow-ups):

- Suggestion cancellation wiring and suggestion error UI (Recommended sequencing
  task 2).
- Image URL scheme validation (task 3).
- Error-boundary reset and retry affordance (task 4).

## Tasks

- [x] Create branch from `main`
- [x] Add `src/utils/errors.ts` and unit tests
- [x] Refactor `fetchLyrics`, `fetchSuggestions`, and `ErrorFallback` to use it
- [x] Add ADR-0007 and update related documentation
- [x] Run all gates
- [x] Commit branch and push (no PR yet)

## Checks

- `pnpm run typecheck` (`tsc --noEmit`) — passed
- `pnpm run lint` (`eslint . --max-warnings=0`) — passed
- `pnpm test -- --run` — passed (10 files, 75 tests)
- `pnpm run test:coverage` — passed (92.09% statements, 88.72% branches)
- `pnpm run build` — passed (Vite 8.4.4, 86 modules)
- `pnpm exec playwright test` — passed (7 tests)
- `typos --config _typos.toml` — passed
- `./bin/mise run ci:build`, `ci:test`, `ci:lint` — passed
- `git diff --check` — passed

## Follow-ups

- Recommended sequencing task 2: suggestion cancellation (problem 4) and
  suggestion error UI (problem 1).
- Recommended sequencing task 3: untrusted image URL scheme validation
  (problem 2).
- Recommended sequencing task 4: error-boundary reset/retry (problem 3).
- Do not open the PR until requested.

## History snapshot

- Base: `main` at `cd713d3` (`feat: show track duration and artist image in results`)
- Branch: `feat/api-error-classification`
- Commits on branch:
  - `feat: add centralized API error classification`
  - `docs: record API error classification decision`
- Status: task 1 implemented; all gates green locally; branch pushed without a
  pull request (per request).
