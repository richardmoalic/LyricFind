# LyricFind Documentation

Operational docs for maintaining and extending LyricFind:

- [`docs/PRD.md`](PRD.md) — product scope, requirements, metrics, and non-goals.
- [`.agent/decisions/README.md`](../.agent/decisions/README.md) — authoritative
  Architecture Decision Records (ADRs).
- [`.agent/branches/`](../.agent/branches/) — branch task lists and history
  snapshots.
- [`AGENTS.md`](../AGENTS.md) — engineering rules, commands, and repo conventions.
- Generated API reference — `docs/api/` (local build output, not committed).

## API documentation (TypeDoc)

TypeDoc reads TypeScript types and JSDoc from `src/` and builds a static HTML API
reference in `docs/api/`.

```bash
pnpm install --frozen-lockfile
pnpm run docs
```
Then open `docs/api/index.html`.

Configuration lives in [`typedoc.json`](../typedoc.json):

- Entry points: `src/` expanded into per-module pages.
- Type checking uses `tsconfig.json`.
- Private, external, and internal declarations are excluded.
- Output goes to `docs/api/` and is cleaned on each build.
- `treatWarningsAsErrors` and `validation.notDocumented` are enabled: unresolved
  references or undocumented exported APIs fail the build with a non-zero exit
  code.

Generated files in `docs/api/` are build artifacts like `dist/` and `coverage/`.
They are ignored by Git, ESLint, and `typos`, and must not be edited by hand.
Do not create a release or tag just to regenerate documentation.

## File-header-doc-block convention

Every hand-authored TypeScript/TSX file must start with the standardized
file-header-doc-block before its imports (ADR-0018). The canonical blueprint:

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

In languages where `#` is a comment leader the same fields are rendered with
`#` in place of ` * `; in TypeScript the ` * ` block comment form above is what
appears at the top of each module. In TypeScript files the same fields and
separator lines are rendered as a block comment:

```ts
/**
 * ==========================================================
 * NAME: SearchBar.tsx
 * TYPE: React search form component
 * PURPOSE: Provides labelled artist/song inputs, debounced suggestions,
 *          keyboard navigation, and validated submission.
 * DEPENDENCIES: react, @/components/Suggestion/Suggestion, ...
 * USE CASES: Typing queries for suggestions, selecting a suggestion to prefill
 *            metadata, keyboard navigation, and submitting a lyrics search.
 * ==========================================================
 */
```

Field rules:

| Field | Content |
|---|---|
| `NAME` | File basename, including extension (for example `Query.tsx`). |
| `TYPE` | One of the controlled vocabulary values below. |
| `PURPOSE` | What the module owns, its key behavior, and important invariants. |
| `DEPENDENCIES` | Internal and external modules and services, or `none`. |
| `USE CASES` | Concrete flows/callers the module supports. |

### Controlled TYPE vocabulary

| TYPE value | Applies to |
|---|---|
| `React component` | React component modules in `src/components/`. |
| `React hook` | Custom React hook modules in `src/components/`. |
| `Utility module` | Pure utility/logic modules in `src/utils/`. |
| `Type definitions` | Shared domain type declarations (`src/types.ts`). |
| `Entry point` | Application entry point (`src/main.tsx`). |
| `Test suite` | Vitest / Playwright test files under `tests/` / `playwright/`. |
| `Configuration module` | Root configuration modules (`vite.config.ts`, `playwright.config.ts`). |
| `Tooling script` | Repository tooling scripts (`scripts/mutationDiffScope.ts`). |

Scope: all hand-authored `.ts`/`.tsx` files under `src/`, `scripts/`, `tests/`,
and `playwright/`, plus root TypeScript configs (`vite.config.ts`,
`playwright.config.ts`). `tests/docs/fileHeaders.test.ts` verifies every file
starts with the complete block and matching basename, and that header content
meets quality rules; update the block whenever a module's responsibilities or
dependencies change.

## JSDoc for exported APIs

- Every exported declaration in `src/` (types, interfaces, constants, classes,
  functions, hooks, and components) carries JSDoc.
- Property fields and component Props interfaces document each field's meaning
  or contract.
- Functions, hooks, methods, and constructors use `@param` for non-obvious
  parameters and `@returns` where useful; error factories and throwing functions
  document failure behavior with `@throws` or prose.
- Component Props interfaces are exported from their component modules so
  TypeDoc can resolve their references.
- Test/config files are documented by their file-header-doc-block; reusable test
  helpers also carry JSDoc.

## Adding or changing a module

1. Add or update the file-header-doc-block at the top of the file.
2. Add or update JSDoc on exported declarations and Props fields.
3. Add or update behavior tests (Vitest and, for user flows, Playwright).
4. Run `pnpm run docs`, `pnpm run typecheck`, `pnpm run lint`,
   `pnpm run test:coverage -- --run`, and `pnpm run build`. Run relevant
   mutation and Playwright checks when behavior changes.

## Related decisions

- [ADR-0018: TypeDoc and file-header-doc-block](../.agent/decisions/0018-typedoc-and-file-header-doc-block.md)
- [ADR-0006: Tool versioning](../.agent/decisions/0006-tool-versioning-strategy.md)
- [ADR-0011: Coverage and E2E workflow](../.agent/decisions/0011-coverage-gate-and-e2e-workflow.md)
