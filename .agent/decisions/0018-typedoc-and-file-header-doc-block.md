# ADR-0018: Introduce TypeDoc and the file-header-doc-block convention

- Status: Accepted
- Date: 2026-12-23
- Related: ADR-0006, ADR-0011, ADR-0017, docs/PRD.md §7–8

## Context

The app has no generated API reference and no repository-wide module header
convention. Source intent currently lives in TypeScript types, tests, ADRs, and
inline code; exported utility/component APIs are undocumented. As the app and
its test/mutation tooling grow, contributors and AI agents need a consistent
way to discover what each module owns, what it depends on, and how to call
public APIs.

The requested standard has two parts:

1. A TypeScript-native API documentation generator that can run locally with
   strict validation and no runtime impact.
2. A file-header-doc-block on hand-authored modules using this canonical
   blueprint:

   ```text
   # ==========================================================
   # NAME:
   # TYPE:
   # PURPOSE:
   # DEPENDENCIES:
   # USE CASES:
   # ==========================================================
   ```

Constraints:

- One source of tool truth: dependency ranges in `package.json` and resolved
  versions in `pnpm-lock.yaml` (ADR-0006). Do not hardcode tool versions in
  scripts or workflows.
- Keep strict TypeScript, runtime behavior, bundle contents, coverage
  thresholds, mutation thresholds, accessibility, and `ci-gates` unchanged.
- Generated build artifacts (`dist/`, `coverage/`, `reports/`) are not
  committed.
- Do not create a v1 release or tag without explicit user approval.

## Decision

1. Add `typedoc` to `devDependencies` through pnpm and add a `package.json`
   `docs` script (`typedoc`). No runtime dependency or production bundle change.
2. Add `typedoc.json` with:
   - `entryPoints: ["src"]` and `entryPointStrategy: "expand"` so each source
     module gets an API page.
   - `tsconfig: "tsconfig.json"`, `readme: "none"`, `excludePrivate`,
     `excludeExternals`, `excludeInternal`, `includeVersion`, and
     `cleanOutputDir`.
   - `out: "docs/api"` as generated, non-committed output.
   - `treatWarningsAsErrors: true` and `validation.notDocumented: true` so
     unresolved references and undocumented exported APIs fail `pnpm run docs`
     instead of warning; a broken or incomplete docs build fails rather than
     silently shipping warnings.
3. Ignore generated `docs/api/` in Git, ESLint, and `_typos.toml`, matching
   other build artifacts. TypeDoc output is reproducible with `pnpm run docs`;
   publishing generated HTML is a separate decision and out of scope.
4. Require the file-header-doc-block at the top of every hand-authored
   TypeScript/TSX file in `src/`, `scripts/`, `tests/`, `playwright/`, plus
   `vite.config.ts` and `playwright.config.ts`. TypeScript renders the same
   blueprint as a `/** ... */` block with ` * ` prefixes; fields and separator
   lines stay unchanged:

   ```ts
   /**
    * ==========================================================
    * NAME:
    * TYPE:
    * PURPOSE:
    * DEPENDENCIES:
    * USE CASES:
    * ==========================================================
    */
   ```

   Required field semantics:
   - `NAME`: file basename with extension.
   - `TYPE`: one of the controlled vocabulary values in `docs/README.md`
     (`React component`, `React hook`, `Utility module`, `Type definitions`,
     `Entry point`, `Test suite`, `Configuration module`, `Tooling script`).
   - `PURPOSE`: what the module owns, its key behavior, and important
     invariants.
   - `DEPENDENCIES`: internal/external modules and services, or `none`.
   - `USE CASES`: concrete flows/callers the module supports.

   Place the block before imports and keep it current when responsibilities or
   dependencies change. `tests/docs/fileHeaders.test.ts` verifies presence,
   basename matching, TYPE vocabulary membership, and content quality.
5. Require JSDoc on exported declarations in `src/` (types, interfaces,
   constants, classes, functions, hooks, and components), including property
   and Props field contracts and `@param`/`@returns`/`@throws` where relevant.
   Export the six component Props interfaces referenced by default-exported
   components — `ErrorFallbackProps`, `QueryProps`, `QueryErrorBoundaryProps`,
   `SearchBarProps`, `SuggestionProps`, and `SuggestionErrorProps` — so TypeDoc
   resolves them without unexported-reference warnings. This is a type-only
   export with no runtime behavior change. Tooling exports in
   `scripts/mutationDiffScope.ts` and reusable test helpers also carry JSDoc.
6. Document generation, the header template, field rules, scope, and JSDoc
   expectations in `docs/README.md`; register ADR-0018 in
   `.agent/decisions/README.md` and update `AGENTS.md` (ADR table, stack,
   layout, rules, commands, documentation index).
7. Validate with `pnpm run docs` (zero warnings/errors), `typecheck`, `lint`,
   coverage tests, build, Playwright, `typos`, and diff-scoped mutation checks.
   Leave the pull request open for explicit user review; no self-merge and no
   release/tag.

## Rationale

- TypeDoc consumes existing TypeScript types and JSDoc directly, so docs stay
  close to the code and compile against the same strict `tsconfig.json` without
  a second schema or runtime cost.
- Making documentation warnings fatal prevents rot: missing exported docs or
  broken references fail the docs command immediately.
- The file-header-doc-block gives humans and AI agents quick, uniform context
  for every module before reading implementation details, while remaining
  lightweight comments with zero runtime effect.
- Keeping `docs/api/` ignored follows the repository's existing artifact policy
  and avoids committing generated HTML, search assets, or noise into diffs.
- Exporting the Props interfaces improves the public API reference and resolves
  the six initial TypeDoc reference warnings without changing runtime code.

## Consequences

- Positive: contributors get a navigable API reference via `pnpm run docs`, a
  strict docs build, and consistent module metadata across app, tests,
  Playwright specs, scripts, and configs.
- Positive: public types and functions now document their contracts and
  failure behavior; six Props interfaces are public type-only exports.
- Positive: generated output is isolated from Git, ESLint, and spelling checks;
  no release, tag, runtime dependency, or runtime behavior change.
- Negative: future modules and exported APIs require header/JSDoc maintenance;
  `pnpm run docs` must be run when changing docs or exported declarations.
- Limitation: `pnpm run docs` is not yet wired into CI because `ci-gates` is
  external. Header presence is enforced by `tests/docs/fileHeaders.test.ts`;
  header content quality and JSDoc quality remain review concerns, while
  TypeDoc enforces documented exports at docs-build time.
- Follow-ups: add a docs check in CI once a consumer workflow or `ci-gates` docs
  gate is available; decide separately whether to publish generated HTML; do
  not create a v1 release/tag without explicit approval.
