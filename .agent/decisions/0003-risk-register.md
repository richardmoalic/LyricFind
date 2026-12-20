# ADR-0003: Risk register

- Status: Accepted
- Date: 2026-12-20

## Context

LyricFind depends on public third-party endpoints and renders untrusted text.
Risks must be tracked and mitigated, and reviewed at release.

## Decision

Track the following risks for v1.

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| API downtime / rate limiting (`/suggest`, `/v1`) | No suggestions or lyrics | Medium | Specific error messaging; Playwright route interception in tests; future provider fallback |
| Incomplete catalog → false `No lyrics found` | User sees no result for a real song | Medium | Clear message suggesting spelling check; document provider limit |
| CORS / contract changes | Total fetch failure | Low | Centralize request logic; monitor API; e2e intercepts |
| Unencoded special characters | Spurious 404s | Medium | `encodeURIComponent` + unit tests |
| Lyrics markup / long content | XSS / layout breakage | Low | Render as plain text; CSS wrapping |
| v4/v5 error-handling regression | Blank result area | Medium | Explicit v5 handling + error boundary + failure-mode tests |

## Rationale

The app is a thin client over an unversioned public API with no SLA; explicit
mitigations keep failures understandable and contained.

## Consequences

- Availability risk of `api.lyrics.ovh`/Deezer is accepted for v1.
- A backend proxy/cache remains a post-MVP option (see PRD §9).
