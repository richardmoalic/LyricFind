# ADR-0007: Centralized API error classification and cancellation-safe handling

- Status: Accepted
- Date: 2026-12-21

## Context

LyricFind calls two unauthenticated public endpoints (`/suggest` and `/v1`) and
must map failures to explicit, specific UI states (PRD FR-8, ADR-0003,
ADR-0005). Error mapping was written inline in `Query.tsx`, `/suggest` failures
were not classified, and cancellation errors (`AbortError` / TanStack
`CancelledError`) had no dedicated handling, allowing them to be mistaken for
generic network failures.

Upcoming work — the suggestion error state, request cancellation, retry
affordance, and future provider fallback — needs consistent failure metadata
without changing user-facing copy.

## Decision

1. Add a small typed error module at `src/utils/errors.ts`:
   - `ApiError` extends `Error` with `kind`, optional HTTP `status`, `retryable`
     metadata, and an optional `cause`.
   - Kinds: `aborted`, `bad-request`, `unauthorized`, `forbidden`, `not-found`,
     `rate-limited`, `server-error`, `service-unavailable`, `network`,
     `invalid-response`, `missing-data`, and `unknown`.
   - `classifyHttpStatus(status)` centralizes status mapping: 400 →
     `bad-request`; 401 → `unauthorized`; 403 → `forbidden`; 404 →
     `not-found`; 429 → `rate-limited` (retryable); 502/503/504 →
     `service-unavailable` (retryable); other 5xx → `server-error`
     (retryable); other 4xx → `bad-request`; everything else → `unknown`.
   - Factories (`createHttpError`, `createNetworkError`,
     `createInvalidResponseError`, `createMissingDataError`, `createAbortError`)
     keep endpoint request code consistent.
   - `isAbortError` detects native `AbortError`, TanStack's `CancelledError`,
     the `CanceledError` spelling, `ABORT_ERR` codes, and `ApiError` aborts.
   - `getUserMessage` extracts curated messages for `ErrorFallback`, preserving
     existing fallback behavior for plain errors, strings, and unknown values.
2. Route `/v1` lyrics and `/suggest` fetch/parse failures through the module:
   - Preserve existing user-facing copy required by PRD FR-8 and ADR-0004:
     `No lyrics found`, `Internal Server Error`, `Data is missing`,
     `Failed to fetch lyrics`, and `Failed to fetch suggestions`.
   - Throw typed `ApiError` values for HTTP, network, malformed-response, and
     missing-data failures.
   - Convert abort/cancellation errors to `ApiError` with kind `aborted`
     (message `Request was cancelled`) instead of a generic fetch failure.
   - Do not expose raw HTTP statuses or provider messages in the UI; status and
     cause remain internal metadata.
3. Keep automatic retry disabled (`retry: false`) per PRD FR-5. `retryable` is
   metadata for future retry/recovery UI, not auto-retry behavior.
4. Statuses such as 400, 429, 502, 503, and 504 keep the generic fallback
   message in v1. Giving them distinct copy requires updating PRD FR-8 and
   ADR-0004; centralizing classification makes that a one-place change later.
5. Out of scope for this decision: wiring `AbortSignal` cancellation into query
   functions, rendering a suggestion error state, validating image URL schemes,
   and resetting the render error boundary.

## Rationale

- One classification source avoids divergent status handling across endpoints
  and tests.
- Typed metadata (`kind`, `status`, `retryable`) supports cancellation
  suppression, future retry affordance, logging, and multi-provider fallback
  without matching on error strings.
- Preserving PRD/ADR-0004 copy avoids user-visible regressions, while mapping
  unmandated statuses to the generic fallback satisfies FR-8.
- Keeping abort errors distinguishable preserves TanStack Query cancellation
  semantics when signals are wired into queries in a follow-up.

## Consequences

- Positive: consistent, testable error classification; cancellation-safe
  handling; a clear place to add status policy later.
- Negative: adds one utility module and typed error objects; fetch functions
  and `ErrorFallback` now depend on it.
- Neutral: no user-facing copy change in v1 and no auto-retry behavior change.
- Tests cover status classification, factory metadata, abort handling in both
  endpoints, and existing UI copy parity.
