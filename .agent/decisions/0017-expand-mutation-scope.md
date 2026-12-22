# ADR-0017: Expand mutation testing to React components and close survivor gaps

- Status: Accepted
- Date: 2026-12-22
- Related: ADR-0012, ADR-0015, ADR-0016, docs/PRD §7–8

## Context

ADR-0012 initially limited StrykerJS to `src/utils/**/*.ts` and
`src/components/Query/**/*.tsx` while the baseline stabilized, and explicitly
deferred mutating UI-only components. ADR-0015 kept those globs while adding
diff-scoped PR mutation runs. Component tests now cover the remaining UI
behavior, so the initial scope restriction no longer reflects the test surface.

A forced full pass over the expanded component scope (623 mutants) initially
scored 86.15% (525 killed, 10 timed out, 86 survived, 2 runtime errors), below
the unchanged break threshold of 90. Survivors concentrated in SearchBar (60),
`useSuggestions` (11), `src/utils/suggestions.ts` (7), Suggestion (5),
`src/utils/errors.ts` (2), and Query (1). Several were equivalent or redundant
defensive mutations, but the report also exposed concrete untested behavior:
focus/dismissal state transitions, keyboard `preventDefault` rules, combobox
ARIA attributes, metadata clearing after edits, stale suggestion errors,
selection/reset behavior, and cache metadata.

## Decision

1. Expand `stryker.config.json` `mutate` to:
   - `src/utils/**/*.ts`
   - `src/components/**/*.ts`
   - `src/components/**/*.tsx`
   Keep thresholds unchanged at high 95, low 92, break 90. Do not weaken gates,
   `ci-gates`, or diff-scoped PR behavior. The diff-scope script already reads
   the globs from `stryker.config.json`, so no workflow change is required.
2. Remove redundant production branches that produced equivalent survivors
   without changing behavior:
   - classify HTTP 400 through the general 4xx branch in `classifyHttpStatus`;
   - rely on the default non-retryable kind for `createMissingDataError`;
   - let `new URL()` reject blank trimmed image URLs instead of pre-checking;
   - remove the redundant `ApiError` branch in `getUserMessage`;
   - simplify SearchBar visible-error/state resets now guaranteed by the
     suggestion hook and focus/change handlers.
3. Strengthen tests and assertions for real gaps:
   - status-classification boundaries (400/499/599/600) and omitted `cause`
     property behavior for `ApiError`;
   - suggestion parsing/abort behavior (no JSON read after abort);
   - option IDs/classes/labels, mouse-down default prevention, and React key
     warnings in Suggestion;
   - trim/clear debounce behavior, stale and aborted errors, query key, and
     5-minute stale time in `useSuggestions`;
   - SearchBar combobox/spellcheck attributes, focus-based reopening, clearing
     metadata and highlight state on edits, no fetches while no field is
     active, form default prevention, Escape-before-response handling,
     Arrow/Enter default-prevention rules, refetch-error and shrinking-result
     guards;
   - Query cache key and reset-key recovery on prop changes.
4. Keep defensive validation in suggestion parsing where mutations are
   equivalent because downstream truthiness/optional checks already reject
   malformed values. Document remaining equivalent survivors in the report and
   ADR rather than adding assertion-only tests or weakening downstream safety.
5. Validate the expanded scope in a clean full `ci:mutation` run before merge.

## Validation

- Local gates after implementation: `pnpm run typecheck`, `pnpm run lint`,
  `pnpm run test:coverage -- --run` (16 files, 157 tests; 97.8 statements,
  96.95 branches, 100 functions, 97.77 lines), `pnpm run build`, typos,
  policy checks, and Playwright (80 tests across all five browser projects).
- Clean full `./bin/mise run ci:mutation` (2026-12-22): 595 mutants — 569
  killed, 10 timed out, 14 survived, 0 no-coverage, 2 runtime errors — score
  **97.64%** in 8m17s. This meets the unchanged thresholds (high 95, low 92,
  break 90). The earlier forced baseline before cleanup scored 86.15% across
  623 mutants; removing redundant branches/state writes and adding tests also
  reduced the mutant count.
- Remaining 14 survivors are retained defensive/equivalent guards:
  - `Query.tsx` object-type guard: primitives and objects follow the same
    missing-data outcome through downstream property checks.
  - `SearchBar.tsx` initial highlight/dismissed state, active-field render
    guard, post-submit resets, and suggestion-existence guard are either
    unobservable before interaction/next state change or bounds-protected by
    the highlighted-index check on the dense parsed result array.
  - `src/utils/suggestions.ts` object/non-empty-string parsing guards: all
    malformed-value mutations reach identical outcomes because downstream
    truthiness, optional chaining, and field checks remain in place. The
    guards stay because the API payload is untrusted.
- The two runtime errors are invalid-submit guard mutations whose mutated path
  dereferences a null search result during event handling; they do not lower
  the computed score and are recorded here rather than weakening validation.

## Rationale

- Mutation testing now covers every executable component source under
  `src/components` in addition to utilities, matching the app's stateful UI
  behavior and the Vitest suite that tests it.
- Closing survivor gaps improves assertion strength rather than increasing
  coverage percentages; tests now verify interaction semantics, not just that
  components render.
- Removing redundant branches reduces maintenance surface and equivalent
  survivors without changing user-visible behavior.

## Consequences

- Positive: stronger regression signal for ARIA, keyboard/focus flow, cache
  behavior, and error handling across all components.
- Positive: thresholds remain strict and unchanged; PR diff-scoped mutation
  automatically respects the expanded scope.
- Negative: full mutation runs cover more mutants and take longer; a few
  defensively equivalent survivors remain by design. Timeout/classification
  variance means clean full runs are the authority, as in ADR-0012.
- Follow-up: making the PR `mutation` check a required branch protection check
  remains a repository-admin decision once the expanded scope is stable.
- Out of scope: creating a v1 release/tag, changing pipeline checks, or
  weakening coverage/Stryker thresholds.
