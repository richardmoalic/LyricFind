# fix/image-url-validation — task list

## Scope

Implement Recommended sequencing task 3: untrusted image URL scheme validation.

- Add a shared `sanitizeImageUrl` helper that trims input, parses with `URL`,
  and accepts only `http:`/`https:` URLs; reject malformed, relative, and other
  schemes (`javascript:`, `data:`, `blob:`, `file:`, etc.).
- Apply validation when parsing `/suggest` image metadata (`cover_big` →
  `cover`, `picture_medium` → `artistImage`), keeping the suggestion entry even
  when its image URLs are rejected.
- Apply validation at render boundaries in `Suggestion.tsx` and `Query.tsx` as
  defense in depth; invalid cover art uses the existing `♪` placeholder and
  invalid artist images are omitted.
- Update Playwright image fixtures from `data:` URLs to intercepted HTTPS URLs
  and add regression coverage for unsafe image URLs.
- Record the decision in ADR-0009 and update related docs.

Out of scope for this branch (follow-ups):

- Error-boundary reset and retry affordance (task 4).
- Image proxying, MIME/content validation, size limits, CSP, or preview URL UI.
- Validating non-image metadata URLs.

## Tasks

- [x] Create branch from `main`
- [x] Add `sanitizeImageUrl` utility and unit tests
- [x] Sanitize `/suggest` image parsing
- [x] Sanitize image rendering in `Suggestion` and `Query`
- [x] Add component, App, and Playwright regression coverage
- [x] Add ADR-0009 and update related documentation
- [x] Run all gates
- [x] Commit and push branch (no PR yet)

## Checks

- `pnpm run typecheck` (`tsc --noEmit`) — passed
- `pnpm run lint` (`eslint . --max-warnings=0`) — passed
- `pnpm test -- --run` — passed (11 files, 99 tests)
- `pnpm run test:coverage` — passed (92.75% statements, 89.45% branches)
- `pnpm run build` — passed (Vite 8.4.4, 88 modules)
- `pnpm exec playwright test` — passed (9 tests)
- `typos --config _typos.toml` — passed
- `./bin/mise run ci:build`, `ci:test`, `ci:lint` — passed
- `git diff --check` — passed

## Follow-ups

- Recommended sequencing task 4: error-boundary reset/retry (problem 3).
- Optional hardening if requested later: image proxy, MIME/size validation.

## History snapshot

- Base: `main` at `9daca08` (`fix: cancel stale suggestion requests and show errors (#6)`)
- Branch: `fix/image-url-validation`
- Commits on branch:
  - `fix: validate suggestion image URL schemes`
  - `docs: record image URL validation decision`
- Status: task 3 implemented; all gates green locally; branch pushed without a
  pull request.
