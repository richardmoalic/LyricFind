# Branch: docs/introduce-typedoc

## Scope

Introduce TypeDoc API documentation generation and the standardized
file-header-doc-block convention (ADR-0018):

- Add TypeDoc as a pinned devDependency with `typedoc.json`, a `docs` package
  script, and ignored generated output under `docs/api/`.
- Add the file-header-doc-block to every hand-authored TypeScript/TSX file
  (`src/`, `scripts/`, `tests/`, `playwright/`, and root TypeScript configs).
- Add JSDoc to exported application symbols and export component Props
  interfaces so TypeDoc can resolve references without warnings.
- Document the workflows in `docs/README.md` and update `AGENTS.md`,
  `.agent/decisions/README.md`, `.gitignore`, `_typos.toml`, and
  `eslint.config.js`.
- Preserve runtime behavior, API contracts, coverage, mutation, and
  accessibility gates. Do not create a release or tag.

## Tasks

- [ ] Add ADR-0018 and register it in the ADR index and `AGENTS.md`.
- [ ] Configure TypeDoc (`typedoc.json`, `package.json`, lockfile, ignores).
- [ ] Add the file-header-doc-block to all hand-authored TypeScript/TSX files
  and enforce it with `tests/docs/fileHeaders.test.ts`.
- [ ] Add JSDoc to exported APIs and export the six component Props interfaces.
- [ ] Write `docs/README.md` covering generation and the header convention.
- [ ] Validate TypeDoc, typecheck, lint, coverage, build, Playwright, typos, and
      diff-scoped mutation checks; open a PR for explicit user review.

## Checks

- [x] `pnpm run docs` — zero warnings/errors; generated `docs/api/index.html`
  (v0.0.0) shows API pages including `SearchBar` and `ApiError`
- [x] `pnpm run typecheck`
- [x] `pnpm run lint`
- [x] `pnpm run test:coverage -- --run` — 17 files, 199 tests passed; 97.8%
  statements, 96.95% branches, 100% functions, 97.77% lines
- [x] `pnpm run build` — built in 595ms
- [x] `pnpm exec playwright test` — 95 tests passed across five projects
- [x] `typos --config _typos.toml`
- [ ] `MUTATION_BASE_REF=origin/main pnpm run test:mutation:diff` (after commit)
- [ ] CI checks on the pull request

## Follow-ups

- Add a docs build check to CI if the external `ci-gates` platform gains a
  docs gate or a consumer workflow is added.
- Decide separately whether generated API HTML should be published to a static
  docs site.
- v1 release/tag remains out of scope until explicitly approved.

## History snapshot

- Created from `origin/main` at `0f3b335` on 2026-12-23.
- Started clean at `0f3b335`; implementation adds TypeDoc config/dependency,
  `docs/README.md`, ADR-0018, file headers, JSDoc, Props exports, and the
  header convention test.
- Local docs/typecheck/lint/coverage/build/typos/Playwright checks pass
  (2026-12-23); mutation diff and PR CI pending at hand-off.
