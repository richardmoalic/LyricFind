# ADR-0010: Error-boundary reset and retry affordance

- Status: Accepted
- Date: 2026-12-22

## Context

Query rendering was wrapped in `react-error-boundary` with
`FallbackComponent={ErrorFallback}`, but the boundary had no reset keys and the
fallback had no action, so a render error could only be cleared by reloading or
remounting. Lyrics query errors also rendered `ErrorFallback` without any retry
affordance; retrying a transient `/v1` failure required resubmitting the
search. `ApiError.retryable` metadata (ADR-0007) existed but was unused.
Automatic retry is intentionally disabled (`retry: false`, PRD FR-5).

## Decision

1. Extend `ErrorFallback` with an optional `onRetry?: () => void`. When
   supplied, render a `Try again` button inside the existing `role="alert"`
   fallback; error heading and message copy stay unchanged.
2. Add `QueryErrorBoundary` (`src/components/Query/QueryErrorBoundary.tsx`)
   around the query UI. It uses `fallbackRender` to pass the caught error to
   `ErrorFallback` and wire `resetErrorBoundary` to `onRetry`, and sets
   `resetKeys={[artistName, trackName]}` so a new search automatically clears a
   prior render error. `App`'s existing `searchVersion` remount remains.
3. For `/v1` query errors, wire manual retry to TanStack Query's `refetch`.
   Show `Try again` only when the error is retryable (`ApiError.retryable`) or
   unclassified; non-retryable failures (for example 404 `No lyrics found`,
   malformed/missing data, or aborted requests) keep their existing message
   without a misleading retry action.
4. Keep automatic retry disabled (`retry: false`); retry is manual only.

## Rationale

- A reset callback on the shared fallback gives both render errors and query
  failures one accessible recovery control without duplicating error UI.
- `resetKeys` ensures a render error cannot trap the user when they start a new
  search, even if `Query` is used without a remounting key.
- Using `ApiError.retryable` keeps retry affordances aligned with failure
  classification and avoids suggesting a retry for definitive outcomes such as
  `No lyrics found`.
- Calling `refetch` recovers in place without clearing inputs or triggering the
  search form again, while preserving `retry: false`.

## Consequences

- Positive: transient `/v1` failures can be retried in place; render errors can
  be retried with `Try again` or cleared by a new search; existing error copy
  and caching behavior are preserved.
- Negative: manual retries are not rate-limited or deduplicated beyond
  TanStack Query's in-flight refetch behavior; unclassified errors are treated
  as retryable by default.
- Tests cover `ErrorFallback` retry, `QueryErrorBoundary` button and `resetKeys`
  reset, query retry for 5xx, absence of retry for 404, App-level recovery, and
  Playwright manual retry.
- Out of scope: suggestion retry UI, automatic retry/backoff, provider
  fallback, and global error reporting.
