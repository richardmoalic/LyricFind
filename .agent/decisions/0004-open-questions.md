# ADR-0004: Open questions

- Status: Open
- Date: 2026-12-20

## Context

A few product choices remain unresolved and affect scope or UX. They must be
answered before or during v1.

## Decision

Track these open questions; each is a candidate for a follow-up ADR.

1. Keep the reference's rainbow spinner and baseline styling, or refresh?
2. Is public `api.lyrics.ovh` acceptable for production traffic, or is a
   backend proxy/cache needed before launch?
3. Preserve exact reference copy (`Oops something went wrong!`, `Artist:`,
   `Track:`) or allow copy polish?
4. Any browser/legacy support beyond current evergreen browsers?
5. Include recent searches in v1 rather than defer?

## Rationale

Recording open questions prevents silent assumptions and keeps the PRD honest
about what is decided.

## Consequences

None until resolved. Working defaults: keep baseline styling, `api.lyrics.ovh`
acceptable for v1, preserve reference copy, evergreen browsers only, recent
searches deferred.
