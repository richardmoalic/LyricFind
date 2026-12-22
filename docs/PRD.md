# PRD — LyricFind: Lyrics Lookup App

| Field | Value |
|---|---|
| Status | Draft for review |
| Version | 1.0 |
| Date | 2026-12-20 |
| Target Release | v1.0.0 |
| How & Why (decisions) | [`.agent/decisions/`](../.agent/decisions/) |

LyricFind is a single-page web app for looking up song lyrics. A user types an
artist or song, picks a suggestion from the Deezer-backed `/suggest` endpoint
(artist, title, album cover, duration, 30s preview), then fetches the lyrics via
`/v1/{artist}/{title}`. Loading, success, and specific error states are
first-class. Built in TypeScript with React + Vite, tested with Vitest and
Playwright, delivered through the `ci-gates` pipeline.

## 1. Problem & Context

Lyric seekers often land on ad-heavy, tracker-laden sites or wade through
unrelated results. The reference app (`vanilla_js/lyrics_app`) proved a minimal
two-field lookup, but required exact artist/title knowledge and offered no
discovery or metadata. LyricFind rebuilds it in TypeScript and adds
suggestion-first search with Deezer metadata while keeping the direct lookup as
a fallback.

| Problem | Impact |
|---|---|
| Exact artist/title required | Typos → false `No lyrics found`. |
| No discovery | Users cannot validate a song against a real catalog. |
| No metadata | No cover art, duration, or preview to confirm the right track. |
| Fragile error paths | Third-party failures surface as blank or confusing screens. |

## 2. Goals & Success Metrics

### 2.1 Goals

| ID | Goal | Outcome |
|---|---|---|
| G1 | Reliable lyrics lookup | Lyrics render for valid artist/title pairs. |
| G2 | Discoverable search | Suggestions resolve against the Deezer catalog while typing. |
| G3 | Understandable failures | Every failure mode renders a specific message. |
| G4 | Maintainable, type-safe code | Strict TypeScript, no `any`, lint/type-check/tests pass. |
| G5 | Accessible & responsive | Keyboard-operable, labelled, usable from 320 px. |

### 2.2 Success Metrics

| Metric | Target |
|---|---|
| Successful lookups / valid searches (common tracks) | ≥ 90% |
| Failure modes with a specific message | 100% |
| Crash-free sessions | ≥ 99.9% |
| Unit + e2e suites green in CI | 100% |

## 3. Functional Requirements

Priority: **M** = Must (v1.0.0) · **S** = Should (v1.x) · **C** = Could (future).

**Search & suggestions**
- **FR-1 (M).** Labelled Artist and Song text inputs plus a Search submit
  button; controlled components; Enter submits; valid submit clears both fields.
- **FR-2 (M).** Invalid submit (either field empty/whitespace after trim) is
  ignored; previous result is preserved.
- **FR-3 (M).** Debounced (≈250 ms) calls to `/suggest/{term}` render a
  suggestion dropdown (artist, title, album cover, artist image, duration);
  selecting one prefills Artist and Song and carries the metadata into the
  lyrics result. Only `http:`/`https:` image URLs render; invalid images fall
  back to placeholders/omission. Dropdown is keyboard-navigable
  (arrows/Enter/Escape). In-flight suggestion requests are cancelled when the
  term changes/clears or the form unmounts. Failed suggestion requests render an
  accessible `Failed to fetch suggestions` alert without blocking direct
  lookup.
- **FR-4 (S).** Direct two-field search works without suggestions as a fallback.

**Lyrics lookup & states**
- **FR-5 (M).** Query key `["trackLyrics", artist, song]`; enabled only when both
  are non-empty; `retry: false`; URL segments `encodeURIComponent`-encoded.
- **FR-6 (M).** Pending → spinner with `Loading...`.
- **FR-7 (M).** Success → `Artist: <artist>`, `Track: <song>`, and lyrics body
  (line breaks preserved), plus cover art, artist image, and formatted track
  duration when carried from a selected suggestion. Image metadata renders only
  for valid `http:`/`https:` URLs.
- **FR-8 (M).** Errors → `Oops something went wrong!` plus: 404 `No lyrics
  found`, 500 `Internal Server Error`, missing `lyrics` `Data is missing`,
  other non-OK/network `Failed to fetch lyrics`. Retryable failures show a
  `Try again` action that manually refetches; non-retryable failures do not.
  Render errors are caught by a resettable error boundary with `Try again` and
  reset on a new search.
- **FR-9 (M).** Idle on first load: heading + empty form only.
- **FR-10 (S).** Successful results cached by query key; repeat search is a
  cache hit.

## 4. Non-Goals / Out of Scope

- Streaming, playback beyond the 30s Deezer preview, or lyric/audio sync.
- Accounts, auth, favorites, history, or personalization.
- User-submitted lyrics, editing, or moderation.
- Backend/proxy, API keys, SSR/prerendering, deep-linkable result URLs.
- Multi-language UI or translated lyrics.

## 5. UX & UI

- **Layout:** centered root (max 1280 px); search card (max 400 px, white on
  `#f5f5f5`, 10 px radius, soft shadow); blue `#007bff` button/`#0056b3` hover.
- **Responsive:** usable from 320 px through desktop without horizontal scroll;
  fluid spacing/typography, stacked result header at `<= 560 px`, safe-area-aware
  padding with dynamic viewport height, suggestion dropdown capped at
  `min(360px, 55dvh)`, and wrapped long text.
- **Interaction:** primary inputs/buttons/options provide at least 44 px touch
  targets (48 px search action), readable placeholders, visible focus, active
  feedback, and hover-only effects restricted to hover-capable devices.
- **States:** Idle (form) → Suggesting (dropdown / error alert) → Loading
  (spinner) → Success (metadata + lyrics) → Error (specific message; manual
  `Try again` action when retryable or boundary-caught).
- **Accessibility:** associated labels, visible focus, `role="status"` on the
  loader, `role="alert"` on errors, h1/h2 hierarchy, WCAG 2.1 AA contrast,
  usable at 320 px without horizontal scroll (ADR-0013, ADR-0016).

## 6. Technical Architecture

### 6.1 Stack

| Layer | Choice |
|---|---|
| Language | TypeScript (strict) |
| UI | React ^19.0.0 |
| Build/dev | Vite ^8.0.0 (alias `@` → `src`) |
| Server state | TanStack Query ^5.66.0 |
| Errors | `react-error-boundary` ^5.0.0 |
| Styling | CSS Modules + global `index.css` |
| Unit/component tests | Vitest ^5.1.2 + Testing Library + jest-dom |
| E2E tests | Playwright across Chromium, Firefox, WebKit, and mobile Chrome/Safari (ADR-0013) |
| Accessibility automation | `@axe-core/playwright` WCAG 2.1 AA scans (ADR-0013) |
| Mutation tests | StrykerJS + `@stryker-mutator/vitest-runner` (ADR-0012, ADR-0015) |
| Package manager | pnpm ^12.0.0 |
| Lint | ESLint ^9.19.0 flat config |
| CI/CD | `ci-gates` non-container pipeline (ADR-0001) |

### 6.2 Tool Versioning

Three layers, one source of truth each (ADR-0006):

| Layer | Examples | Source of truth |
|---|---|---|
| Runtime/CLI substrate | Node, pnpm, mise | LyricFind `mise.toml` + `mise.lock` |
| CI/security scanners | gitleaks, trivy, syft, actionlint | `ci-gates` baseline (`mise/ci.toml?ref=v1`) |
| App dependencies | react, vite, vitest, playwright, eslint | `package.json` + `pnpm-lock.yaml` |

Pin runtimes exactly in `mise.toml` (Renovate bumps), commit `mise.lock`, use
the committed `bin/mise` wrapper, and never hardcode versions in workflow YAML.
CI installs with `pnpm install --frozen-lockfile`.

### 6.3 API Contracts

**Suggestions — Deezer-backed (metadata only, no lyrics)**
```
GET https://api.lyrics.ovh/suggest/{term}
→ { "data": [{ "title", "artist": { "name", "picture_medium" },
              "album": { "cover_big" }, "duration", "preview" }] }
```

**Lyrics**
```
GET https://api.lyrics.ovh/v1/{artist}/{title}
→ { "lyrics": "..." }
```

`/suggest` returns no lyrics, so `/v1` is required for the lyrics text. Both
endpoints are public and unauthenticated; parse defensively and map failures per
FR-8 through the centralized error classification module (ADR-0007), keeping
cancellation errors distinct and raw provider details internal. `/suggest`
queries forward TanStack Query's `AbortSignal` so stale requests are cancelled
(ADR-0008). Image metadata from `/suggest` is untrusted; `cover_big` and
`picture_medium` are validated to `http:`/`https:` URLs before use (ADR-0009).
Retryable `/v1` errors expose a manual `Try again` action via `refetch`; render
errors reset through the query error boundary's `resetKeys` on a new search
(ADR-0010).

### 6.4 Structure

```
src/
  main.tsx            # QueryClientProvider + App
  App.tsx             # search state, layout
  types.ts            # Search, LyricsResponse, Suggestion
  utils/handleSearch.ts
  utils/errors.ts       # API error classification (ADR-0007)
  utils/imageUrl.ts     # HTTP(S) image URL validation (ADR-0009)
  components/
    SearchBar/        # inputs + submit
    Suggestion/       # /suggest dropdown, error alert
    Query/            # /v1 fetch + states + resettable error boundary
    LoadingAnimation/
    ErrorFallback/    # error message + retry action
tests/                # Vitest + Testing Library
playwright/           # E2E + WCAG 2.1 AA specs (ADR-0013)
stryker.config.json   # mutation testing configuration (ADR-0012)
scripts/mutationDiffScope.ts # diff-scoped PR mutation ranges (ADR-0015)
```

## 7. Quality & Testing

- **Unit/component (Vitest):** `handleSearch`, `errors` (status classification,
  abort detection, message extraction), `imageUrl` (HTTP(S) scheme validation),
  `SearchBar`, `Suggestion` (debounce, cancellation, error alert, image
  fallback, prefill, keyboard), `Query` (encoded URL, loading, success,
  404/500/missing/rejected, cancellation, image fallback, manual retry,
  recovery), `QueryErrorBoundary` (retry and reset keys), `ErrorFallback`
  (message + retry action), `LoadingAnimation`.
- **E2E (Playwright):** home renders; valid search shows lyrics; invalid shows
  `No lyrics found`; suggestion dropdown prefills; suggestion error alert keeps
  direct search usable; recovery after error and manual retry; unsafe image URLs
  are not rendered. Runs on desktop Chromium, Firefox, WebKit, mobile Chrome
  (`Pixel 7`), and mobile Safari (`iPhone 13`), including the responsive spec
  checking 320 px overflow across idle/suggestion/loading/success/error states
  and 44 px touch targets (ADR-0013, ADR-0016).
- **Accessibility (`@axe-core/playwright`):** WCAG 2.1 AA tag scans cover idle,
  open suggestions, suggestion error, loading, lyrics with metadata, and
  retryable API error states in every browser/mobile project (ADR-0013).
- **Mutation scope script (Vitest):** `mutationDiffScope` diff hunk parsing
  (additions/replacements, deletion-only hunks, new files), range merging,
  scope glob/negation filtering, `--mutate` formatting, and base-ref parsing
  (ADR-0015).
- **Mutation (StrykerJS):** scheduled/manual runs mutate the full configured
  scope (`src/utils/**/*.ts`, `src/components/**/*.ts`, and
  `src/components/**/*.tsx`). Pull requests run diff-scoped mutation for
  changed new-file lines in scope via `scripts/mutationDiffScope.ts`,
  skipping Stryker when no scoped lines changed. Thresholds live in
  `stryker.config.json` and the HTML/JSON report is uploaded by the consumer
  `mutation` workflow (ADR-0012, ADR-0015, ADR-0017).
- **Gates:** `tsc --noEmit`, `pnpm run lint`,
  `pnpm run test:coverage -- --run` (global thresholds: statements 95, branches
  94, functions 98, lines 95; per-glob floors for `src/utils/**`,
  `src/components/Query/**`, and `src/components/SearchBar/**`),
  `pnpm run build`, and `pnpm exec playwright test` all green. `ci-gates` runs
  coverage through `ci:test`; the consumer-owned `e2e` workflow runs Playwright
  in CI across all five projects and accessibility scans (ADR-0011, ADR-0013),
  with Playwright browser caching keyed by lockfile/workflow hash (ADR-0014),
  and the consumer-owned `mutation` workflow runs full StrykerJS passes
  nightly/manually and diff-scoped mutation on pull requests against the PR
  base (ADR-0012, ADR-0015).

## 8. Release Criteria

- [ ] FR-1 – FR-9 (M) implemented and verified; FR-4/FR-10 (S) done or deferred.
- [ ] Acceptance criteria met; unit + e2e suites pass.
- [ ] Type-check, lint, and production build pass.
- [ ] Accessibility checklist and responsive UI/UX verification (320 px through
  desktop, touch targets, overflow states) passed (ADR-0016).
- [ ] `ci-gates` non-container pipeline, consumer `e2e` workflow, scheduled/
  manual full `mutation` workflow, and pull-request diff-scoped mutation
  workflow green on `main`.
- [ ] Explicit user approval received before creating the v1 release.

## 9. Future Enhancements

| Priority | Enhancement |
|---|---|
| S | Deep-linkable search URLs (`?artist=…&song=…`). |
| C | Recent searches/favorites (localStorage). |
| C | Copy/share lyrics. |
| C | Multi-provider fallback if lyrics.ovh is unavailable. |

## 10. Related Documents

- ADR-0001 — `ci-gates` adoption
- ADR-0002 — Reference corrections & file mapping
- ADR-0003 — Risk register
- ADR-0004 — Open questions
- ADR-0005 — Search-suggestion strategy
- ADR-0006 — Tool versioning strategy
- ADR-0007 — Centralized API error classification and cancellation-safe handling
- ADR-0008 — Suggestion request cancellation and suggestion error state
- ADR-0009 — Untrusted image URL scheme validation
- ADR-0010 — Error-boundary reset and retry affordance
- ADR-0011 — Enforce coverage in `ci:test` and run E2E in consumer CI
- ADR-0012 — Add scheduled mutation testing with StrykerJS
- ADR-0013 — Automate WCAG 2.1 AA checks and run E2E across browsers and mobile
- ADR-0014 — Cache Playwright browsers in the consumer E2E workflow
- ADR-0015 — Run diff-scoped mutation testing on pull requests
- ADR-0016 — Responsive UI/UX baseline for v1
- ADR-0017 — Expand mutation testing to React components and close survivor gaps
