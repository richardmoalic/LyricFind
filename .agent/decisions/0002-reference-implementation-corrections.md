# ADR-0002: Reference implementation corrections and file mapping

- Status: Accepted
- Date: 2026-12-20

## Context

The TypeScript rebuild must preserve the reference app's product behavior
(`vanilla_js/lyrics_app`) while fixing defects and inconsistencies observed in
the reference.

## Decision

Apply the following corrections during the TS port.

**Functional**
1. Use TanStack Query v5 error APIs (`isError`/`error` and/or `throwOnError`);
   do not rely on the removed v4 `useErrorBoundary`. v5 does not throw by
   default; the wrapping `ErrorBoundary` is belt-and-suspenders unless
   `throwOnError: true`.
2. `encodeURIComponent` each URL path segment.
3. Trim inputs before emptiness checks.
4. Guard against `trackResult` being undefined so errors cannot fall through to
   `trackResult.lyrics`.
5. Ensure a new valid search clears a prior error (query-key change/reset).
6. Drop `prop-types`; use TypeScript interfaces (reference imported it without
   declaring the dependency).

**Consistency**
1. Use exact file names (`SearchBar.tsx`, `SearchBar.module.css`); the reference
   mixed `Searchbar`/`SearchBar.jsx` and `SearchBar.module.css`/`searchBar.module.css`.
2. Standardize CSS-module class naming (reference mixed kebab-case + bracket access).
3. Unify `Wrapper` (JSX) vs `.wrapper` (CSS).
4. Mount `ReactQueryDevtools` only under `import.meta.env.DEV`.
5. Set page title `LyricFind` and a descriptive meta description.
6. Use explicit test imports instead of `globalThis` helper attachment.

**File mapping (reference → TypeScript)**

| Reference | Target |
|---|---|
| `src/main.jsx` | `src/main.tsx` |
| `src/App.jsx` | `src/App.tsx` |
| `src/utils/handleSearch.js` | `src/utils/handleSearch.ts` |
| `src/components/SearchBar/SearchBar.jsx` | `src/components/SearchBar/SearchBar.tsx` |
| `src/components/SearchBar/searchBar.module.css` | `src/components/SearchBar/SearchBar.module.css` |
| `src/components/Query/Query.jsx` | `src/components/Query/Query.tsx` |
| `src/components/LoadingAnimation/*` | same path, `.tsx` |
| `src/components/ErrorFallback/ErrorFallback.jsx` | `src/components/ErrorFallback/ErrorFallback.tsx` |
| `tests/components/*.test.js(x)` | `tests/components/*.test.ts(x)` |
| `tests/setupTests.js` | `tests/setupTests.ts` |
| `cypress/e2e/App.cy.js` | `playwright/App.spec.ts` |
| `vite.config.js` | `vite.config.ts` |

## Rationale

These corrections remove runtime hazards (unencoded URLs, undefined access,
silent v4/v5 mismatch) and align naming/typing with strict TypeScript.

## Consequences

- Slightly more code than the reference (guards, encoding, typed props).
- Behavior parity is retained for valid inputs; failures are now explicit.
