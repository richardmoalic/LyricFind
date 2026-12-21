# ADR-0009: Untrusted image URL scheme validation

- Status: Accepted
- Date: 2026-12-21

## Context

`/suggest` responses include `album.cover_big` and `artist.picture_medium` URLs
that are rendered in `<img>` elements in the suggestion dropdown and the lyrics
result. The response is untrusted, and those URLs were used directly without
scheme checks. A non-HTTP(S) value such as `javascript:`, `data:`, `blob:`, or a
malformed/relative URL could reach an image `src`, bypassing the input-safety
expectations in AGENTS.md and ADR-0003.

## Decision

1. Add `sanitizeImageUrl(value: unknown): string | null` at
   `src/utils/imageUrl.ts`. It trims string input, parses it with `new URL`, and
   returns the normalized URL only when the protocol is `http:` or `https:`.
   Non-strings, empty or malformed values, relative URLs, and all other schemes
   return `null`.
2. Validate at the `/suggest` parsing boundary in `parseSuggestions`: map
   `album.cover_big` and `artist.picture_medium` through `sanitizeImageUrl`.
   Rejected image values become `null` without dropping the suggestion entry.
3. Validate again at render boundaries in `Suggestion.tsx` and `Query.tsx` as
   defense in depth, so direct props cannot render unsafe schemes. Invalid
   cover art keeps the existing `♪` placeholder; invalid artist images are
   omitted.
4. Scope is scheme validation only. No image proxy, MIME/content inspection,
   size limit, CSP policy, or preview URL UI is added in v1.

## Rationale

- Centralizing the policy in one typed utility keeps parser and components
  consistent and avoids duplicating URL parsing.
- Validating at the parser boundary filters untrusted API data; validating at
  render boundaries protects against future callers that bypass the parser.
- Rejecting images gracefully (placeholders/omission) keeps suggestions usable
  even when metadata contains hostile or broken URLs.

## Consequences

- Positive: non-HTTP(S) image URLs never reach `<img src>`; valid HTTP(S)
  images render unchanged; suggestion entries remain visible without images.
- Negative: Playwright fixtures can no longer use `data:` image URLs; they now
  intercept HTTPS image routes. `data:` artwork from future APIs would be
  rejected unless this ADR is amended.
- Tests cover URL scheme acceptance/rejection, parser filtering, component and
  App fallbacks, and Playwright route coverage.
- Out of scope: task 4 error-boundary reset/retry affordance and non-image URL
  validation.
