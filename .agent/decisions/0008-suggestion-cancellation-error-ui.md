# ADR-0008: Suggestion request cancellation and suggestion error state

- Status: Accepted
- Date: 2026-12-21

## Context

ADR-0007 centralizes API error classification and distinguishes cancellation as
`ApiError` kind `aborted`, but the `/suggest` query in `useSuggestions` did not
forward TanStack Query's `AbortSignal` to `fetch` and discarded non-abort
errors. Superseded requests could continue after the debounced term changed or
the component unmounted, and `/suggest` failures looked like an empty
suggestion list instead of an explicit error state. That obscured the
availability risk tracked in ADR-0003 and missed the "specific error states"
principle.

## Decision

1. `fetchSuggestions(term, signal?)` accepts an optional `AbortSignal`, passes
   it to `fetch`, and checks cancellation at async boundaries. Aborted requests
   throw `ApiError` kind `aborted` per ADR-0007.
2. `useSuggestions` consumes the `signal` supplied by TanStack Query's query
   context and forwards it to `fetchSuggestions`. Consuming the signal lets
   TanStack Query abort the in-flight request when the observer's query key
   changes (debounced term change, cleared input, or field change) or the
   component unmounts.
3. `useSuggestions` returns `{ suggestions, error }` instead of a bare array.
   Cancellation errors are suppressed (`error: null`), and stale errors are
   suppressed while a new raw term is debouncing. Non-abort failures for the
   current debounced term are exposed as `Error | null`.
4. `SearchBar` renders a compact `SuggestionError` popover (`role="alert"`)
   below the form when the active field's current suggestion request fails.
   It uses `getUserMessage` so copy stays centralized (`Failed to fetch
   suggestions`). The suggestion listbox is hidden while the error is visible.
   Escape dismisses it; changing/clearing the term, selecting a suggestion, or
   submitting hides it. Direct two-field search remains usable.
5. Auto-retry remains disabled (`retry: false`) per PRD FR-5. The error is
   feedback only; no suggestion retry button is added in this decision.

## Rationale

- Using TanStack Query's provided signal integrates cancellation with query
  lifecycle and avoids manual controller bookkeeping in components.
- Suppressing abort errors prevents expected cancellation from flashing a
  failure alert or surfacing stale-term errors.
- An inline alert makes `/suggest` outages visible without blocking the direct
  `/v1` lookup fallback users rely on (ADR-0005).

## Consequences

- Positive: superseded suggestion requests are aborted; suggestion failures
  have a specific, accessible UI; direct lookup remains usable.
- Negative: the hook return shape changes from an array to an object; `SearchBar`
  handles one additional UI state and module CSS.
- Out of scope: suggestion retry UI, `/v1` request cancellation wiring, image
  URL scheme validation (task 3), and error-boundary reset/retry (task 4).
- Tests cover signal forwarding, pre-aborted requests, cancellation on term
  change and unmount, error alert copy, Escape dismissal, error clearing, and
  direct-search fallback.
