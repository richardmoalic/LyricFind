# AGENTS.md — LyricFind

## 1. Project Overview

LyricFind is a single-page web app for looking up song lyrics. A user types an
artist or song, picks a suggestion from the Deezer-backed `lyrics.ovh` `/suggest`
endpoint (artist, title, album cover, duration, 30s preview), then fetches the
lyrics via `/v1/{artist}/{title}`. Idle, suggesting, loading, success, and
specific error states are first-class.

The TypeScript rebuild of the reference app (`vanilla_js/lyrics_app`) uses
React + Vite, TanStack Query, pnpm, Vitest, and Playwright, and delivers through
the `ci-gates` non-container pipeline.

### Core principles

| Principle | Meaning |
|---|---|
| One source of tool truth | Runtime/CLI versions in `mise.toml` + `mise.lock`; app dependencies in `package.json` + `pnpm-lock.yaml`; CI scanners from the `ci-gates` baseline. |
| Conventional commits | Commit messages validated by cocogitto (`cog.toml`) and enforced by the lefthook commit-msg hook. |
| Explicit states | Every async path (idle, suggesting, loading, success, error) renders a specific, tested UI. |
| Type-safe by default | Strict TypeScript; no `any`; explicit types for props, API responses, and state. |
| Small focused changes | No unrelated refactoring; preserve behavior unless asked. |
| Accessible and responsive | Labelled controls, keyboard-operable widgets, 44 px touch targets, safe-area-aware layout, usable from 320 px. |
| Real gates, not warnings | Blocking checks fail deterministically; never weaken a gate to make a build pass. |

## Scope (read before proposing any feature)

**In scope:** two-field lyrics lookup, suggestion search with Deezer metadata,
loading and specific error states, caching, unit/component tests, and e2e tests.
Full scope: [`docs/PRD.md`](docs/PRD.md) §3–4.

**Out of scope** (v1): streaming or playback beyond the 30s preview, accounts,
auth, favorites, history, user-submitted lyrics, backend/proxy, SSR or
deep-linkable result URLs, multi-language UI, translated lyrics.

If a request falls out of scope, stop and confirm before implementing.

## Architecture Decision Records

ADRs in [`.agent/decisions/`](.agent/decisions/) are authoritative for accepted
architecture and project-convention decisions. Read the relevant ADR before
changing a subsystem; do not silently contradict one. To change a decision,
propose an amendment or a superseding ADR first.

| ADR | Decision |
|---|---|
| 0001 | Adopt the `ci-gates` reusable CI/CD platform (non-container pipeline) |
| 0002 | Reference implementation corrections and file mapping |
| 0003 | Risk register |
| 0004 | Open questions — closed (working defaults recorded) |
| 0005 | Search-suggestion strategy — `/suggest` for discovery, `/v1` for lyrics |
| 0006 | Tool versioning strategy — three layers, one source each |
| 0007 | Centralized API error classification and cancellation-safe handling |
| 0008 | Suggestion request cancellation and suggestion error state |
| 0009 | Untrusted image URL scheme validation |
| 0010 | Error-boundary reset and retry affordance |
| 0011 | Coverage gate and consumer-owned E2E workflow |
| 0012 | Scheduled mutation testing with StrykerJS |
| 0013 | Automated WCAG 2.1 AA checks and cross-browser/mobile E2E |
| 0014 | Cache Playwright browsers in the consumer E2E workflow |
| 0015 | Diff-scoped mutation testing on pull requests |
| 0016 | Responsive UI/UX baseline for v1 |
| 0017 | Expand mutation testing to React components and close survivor gaps |
| 0018 | Introduce TypeDoc and the file-header-doc-block convention |

---

## 2. Technology Stack

| Layer | Choice |
|---|---|
| Language | TypeScript (strict) |
| UI | React 19 |
| Build/dev | Vite 8 (alias `@` → `src`) |
| Server state | TanStack Query v5 (`["trackLyrics", artist, song]`) |
| Errors | `react-error-boundary`; API failures classified by `src/utils/errors.ts` (ADR-0007) |
| Styling | CSS Modules + global `index.css` |
| Unit/component tests | Vitest + Testing Library + jest-dom |
| E2E tests | Playwright across Chromium, Firefox, WebKit, Pixel 7, and iPhone 13 (ADR-0013) |
| Accessibility tests | `@axe-core/playwright` WCAG 2.1 AA scans (ADR-0013) |
| API docs | TypeDoc + JSDoc + file-header-doc-block (`pnpm run docs`, ADR-0018) |
| Mutation tests | StrykerJS + `@stryker-mutator/vitest-runner` |
| Package manager | pnpm 12 |
| Lint | ESLint 9 flat config |
| Tool substrate | `mise` via a committed `bin/mise` wrapper (ADR-0006) |
| CI/CD | `ci-gates` non-container pipeline (ADR-0001) + consumer-owned E2E and mutation workflows (ADR-0011, ADR-0012, ADR-0015) |

Related ADRs: 0001, 0002, 0006, 0011, 0012, 0013, 0014, 0015, 0016, 0018.

---

## 3. Architecture

### Data flow

```text
user types artist / song
  -> debounced GET /suggest/{term}  (abort stale requests; error alert on failure)
     -> suggestion dropdown -> selection prefills Artist and Song
  -> submit -> GET /v1/{artist}/{title}  (lyrics text only)
     -> loading spinner -> lyrics + metadata | specific error fallback
```

Both endpoints are public and unauthenticated. `/suggest` returns metadata and a
preview only; `/v1` remains the sole lyrics source (ADR-0005).

### Repository layout (planned)

```text
src/main.tsx               # QueryClientProvider + App
src/App.tsx                # search state and layout
src/types.ts               # Search, LyricsResponse, Suggestion
src/utils/handleSearch.ts  # trim + validation
src/utils/errors.ts        # API error classification (ADR-0007)
src/utils/imageUrl.ts      # image URL scheme validation (ADR-0009)
src/components/SearchBar/  # labelled inputs + submit
src/components/Suggestion/ # /suggest dropdown, error alert, cancellation
src/components/Query/      # /v1 fetch, states, resettable error boundary (ADR-0010)
src/components/LoadingAnimation/
src/components/ErrorFallback/ # error message + retry action (ADR-0010)
tests/                     # Vitest + Testing Library
scripts/mutationDiffScope.ts # diff-scoped PR mutation ranges (ADR-0015)
playwright/                # e2e + WCAG 2.1 AA specs (ADR-0013)
docs/PRD.md                # product requirements and scope
docs/README.md             # documentation guide: TypeDoc + file-header-doc-block (ADR-0018)
docs/api/                  # generated TypeDoc HTML (ignored, ADR-0018)
typedoc.json               # strict TypeDoc configuration (ADR-0018)
.agent/decisions/          # ADRs (authoritative)
.agent/branches/           # branch task lists and history snapshots
```

Related ADRs: 0002, 0005, 0007, 0008, 0009, 0010, 0018.

---

## 4. Global Engineering Rules

These rules are mandatory.

1. **One source of tool truth.** Never hardcode tool versions in workflows or
   scripts; update the manifest and lockfile together.
2. **Pin everything immutable.** Dependencies exact or lockfile-pinned; CI
   actions full-SHA with comments; no floating tags.
3. **No unverified remote execution.** No `curl | sh` / `wget | sh`; tools come
   from `mise` or the package manager.
4. **Type safety.** Strict TypeScript; no `any`; no `@ts-ignore` without a
   written justification.
5. **URL encoding.** `encodeURIComponent` every user-supplied URL path segment
   (ADR-0002).
6. **Plain-text rendering.** Render API strings as text; never
   `dangerouslySetInnerHTML`.
7. **Trim and validate input.** Trim before emptiness checks; an invalid submit
   preserves the previous result.
8. **Deterministic gates.** Blocking checks fail on violation; never downgrade
   to warn-only to unblock.
9. **Small, focused changes.** No unrelated refactoring; preserve behavior
   unless asked.
10. **Never weaken tests or security to make a build pass.**
11. **Document modules and public APIs.** Start every hand-authored
    TypeScript/TSX file with the file-header-doc-block and add JSDoc to exported
    APIs covered by TypeDoc (ADR-0018).

Related ADRs: 0002, 0003, 0005, 0006, 0007, 0009, 0018.

---

## 5. Security Requirements

- No secrets or API keys in the client; both endpoints are public and require
  no credentials.
- Encode user input into URL path segments with `encodeURIComponent`.
- Render lyrics and metadata as plain text; no HTML injection.
- Validate untrusted image URLs with `sanitizeImageUrl`
  (`src/utils/imageUrl.ts`, ADR-0009); render only `http:`/`https:` URLs and
  fall back to placeholders for invalid images.
- Ignore `.env` files (except `.env.example`); never commit secrets.
- `gitleaks` scans staged changes in the local pre-commit hook; the `ci-gates`
  secret-scan gate scans history in CI.
- Treat `/suggest` and `/v1` responses as untrusted; parse defensively and map
  failures to specific error messages through the centralized error module
  (`src/utils/errors.ts`, ADR-0007), keeping raw provider details internal.

Related ADRs: 0003, 0005, 0007, 0009.

---

## 6. Testing Requirements

Every significant feature includes tests. Strategy: [`docs/PRD.md`](docs/PRD.md)
§7.

- **Unit/component (Vitest):** `handleSearch`, `errors` (status
  classification, abort detection, message extraction), `imageUrl` (HTTP(S)
  scheme validation), `SearchBar`, `Suggestion` (debounce, cancellation, error
  alert, image fallback, prefill, keyboard navigation), `Query` (encoded URL,
  loading, success, 404/500/missing/rejected, cancellation, image fallback,
  manual retry, recovery), `QueryErrorBoundary` (retry and reset keys),
  `ErrorFallback` (message + retry action), `LoadingAnimation`.
- **E2E (Playwright):** home renders; valid search shows lyrics; invalid search
  shows `No lyrics found`; suggestion dropdown prefills; suggestion error alert
  keeps direct search usable; recovery after error and manual retry; unsafe
  image URLs are not rendered with intercepted HTTPS image fixtures; the
  responsive spec checks 320 px layouts have no horizontal scroll across idle,
  suggestions, loading, success-with-metadata, suggestion-error, and retryable
  error states, and that primary controls meet 44 px touch targets. Projects
  cover desktop Chromium, Firefox, WebKit, mobile Chrome (`Pixel 7`), and
  mobile Safari (`iPhone 13`) (ADR-0013, ADR-0016).
- **Accessibility (axe-core in Playwright):** WCAG 2.1 AA tag scans
  (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) cover idle, open suggestions,
  suggestion error alert, loading, success with metadata, and retryable API
  error states in every browser project (ADR-0013).
- **Mutation scope script (Vitest):** `mutationDiffScope` diff hunk parsing
  (additions/replacements, deletion-only hunks, new files), range merging,
  scope glob/negation filtering, `--mutate` formatting, and base-ref parsing.
- **Documentation convention (Vitest):** `tests/docs/fileHeaders.test.ts`
  verifies every hand-authored TypeScript/TSX file starts with the complete
  file-header-doc-block and matching basename; `pnpm run docs` builds TypeDoc
  with `treatWarningsAsErrors` and undocumented-export validation (ADR-0018).
- **Mutation (StrykerJS):** scheduled/manual runs mutate the full configured
  scope (`src/utils/**/*.ts`, `src/components/**/*.ts`, and
  `src/components/**/*.tsx`); pull requests run diff-scoped mutation for
  changed new-file lines in scope via `scripts/mutationDiffScope.ts` and skip
  Stryker when no scoped lines changed. Thresholds live in
  `stryker.config.json`; it complements coverage by checking assertion strength
  (ADR-0012, ADR-0015, ADR-0017).
- Mock `fetch` in unit tests; intercept API routes in e2e tests so runs are
  deterministic. No real network calls in tests.
- Use a fresh `QueryClient` per test with retries disabled.
- Prefer accessible queries (`getByLabelText`, `getByRole`) over test IDs.
- Add a regression test for every bug fix where practical.

**Gates:** `tsc --noEmit`, `pnpm run lint`,
`pnpm run test:coverage -- --run` (global thresholds: statements 95, branches
94, functions 98, lines 95; per-glob floors for `src/utils/**`,
`src/components/Query/**`, and `src/components/SearchBar/**`), `pnpm run build`,
and `pnpm exec playwright test` must pass; Playwright runs across all five
browser/mobile projects and includes axe accessibility scans (ADR-0013) plus
responsive state/touch-target checks (ADR-0016).
`ci-gates` enforces coverage through `ci:test`; the consumer-owned `e2e`
workflow runs Playwright in CI and caches browser binaries by lockfile/workflow
hash while always installing system dependencies (ADR-0011, ADR-0013,
ADR-0014). Mutation testing runs in the consumer-owned `mutation` workflow:
scheduled/manual runs use the full `ci:mutation` pass, while pull requests run
`ci:mutation:diff` scoped to changed lines against the PR base with the same
Stryker thresholds (ADR-0012, ADR-0015).

Related ADRs: 0002, 0005, 0007, 0008, 0009, 0010, 0011, 0012, 0013, 0014,
0015, 0016, 0017, 0018.

---

## 7. Developer Commands

Application commands (once the runtime scaffold lands):

```bash
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm run lint
pnpm run docs
pnpm test -- --run
pnpm run test:coverage -- --run
pnpm run test:mutation
pnpm run test:mutation:full
MUTATION_BASE_REF=origin/main pnpm run test:mutation:diff
pnpm exec playwright test
```

`pnpm run docs` writes ignored HTML to `docs/api/` and fails on TypeDoc
warnings, unresolved references, or undocumented exported APIs; run it when
changing exported declarations or JSDoc (ADR-0018).

Local checks and hooks:

```bash
lefthook install                              # install git hooks
lefthook run pre-commit                       # run pre-commit checks manually
typos --config _typos.toml                    # spell-check the repository
cog verify --file .git/COMMIT_EDITMSG         # validate a commit message
```

Tool substrate (ADR-0006; once bootstrapped):

```bash
./bin/mise install --locked
./bin/mise lock
./bin/mise run ci:build
./bin/mise run ci:test
./bin/mise run ci:e2e
./bin/mise run ci:mutation
MUTATION_BASE_REF=origin/main ./bin/mise run ci:mutation:diff
./bin/mise run ci:lint
```

---

## 8. Git and Commit Conventions

- **Trunk-based:** short-lived branches from `main` named `<type>/<kebab-slug>`
  (for example `chore/bootstrap-config`, `feat/search-suggestions`).
- **Conventional Commits** enforced by cocogitto (`cog.toml`): `build`, `chore`,
  `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `style`, `test`, `security`.
- **Signed commits:** SSH commit signing is enabled; do not disable it.
- **Hooks (lefthook):** pre-commit runs `gitleaks` and `typos` on staged files;
  commit-msg runs `cog verify`. Once `mise` is bootstrapped, hooks delegate to
  `./bin/mise run <task>` so lefthook only routes git events (ADR-0006).
- **Spelling:** `typos --config _typos.toml`; project vocabulary lives in
  `_typos.toml`.
- **Branch task list:** create `.agent/branches/<branch-slug>.md` when a branch
  is created (slashes become hyphens), with Scope, Tasks, Checks, Follow-ups,
  and History snapshot.
- **Changes reach `main` through pull requests.** Branch protection enforces
  PRs, linear history, signed commits, and required CI checks, but this solo
  project does not require an approving-review count. Every PR (including
  agent-authored changes) still requires explicit user review before merge;
  agents leave PRs open and do not self-merge.

---

## 9. Planning

Planning state lives in the repository, not only in the conversation.

| Artifact | Location | Contents |
|---|---|---|
| Branch task list | `.agent/branches/<branch-slug>.md` | Scope, task checklist, checks, history snapshot |
| ADRs | `.agent/decisions/NNNN-*.md` | Accepted decisions (how and why) |
| Product scope | [`docs/PRD.md`](docs/PRD.md) | Requirements, metrics, non-goals |

Create a branch task list only when the branch is created, and refresh the
history snapshot at start, hand-off, and before merge. Planning artifacts do not
replace tests, ADRs, or documentation.

---

## 10. Documentation Index

Before modifying a subsystem, read its relevant documentation.

| Document | Purpose |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Product scope: problem, goals/metrics, requirements, non-goals. |
| [`docs/README.md`](docs/README.md) | Documentation guide: TypeDoc generation, file-header-doc-block, and JSDoc expectations. |
| [`.agent/decisions/`](.agent/decisions/) | Authoritative ADRs (how and why). |
| [`.agent/branches/`](.agent/branches/) | Branch-scoped task lists and history snapshots. |
| `AGENTS.md` | This operating guide. |

---

## 11. Instructions for AI Coding Agents

Before making changes: (1) read this file; (2) identify the subsystem; (3) read
its guidelines and ADRs; (4) inspect the existing implementation; (5) preserve
established architecture and naming.

While implementing: prefer small focused changes; avoid unnecessary
dependencies; no unrelated refactoring; preserve existing functionality unless
asked; explain important architectural decisions; add tests for new behavior;
preserve accessibility; never weaken security or a gate to make a test pass.

After implementation: run relevant tests and linting; report changed files;
report tests executed and remaining limitations; leave the PR open for
explicit user review before merge (do not self-merge).

If a requirement conflicts with a constraint, stop and explain the conflict
rather than silently violating the architecture.
