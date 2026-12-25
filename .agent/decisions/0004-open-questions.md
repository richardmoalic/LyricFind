# ADR-0004: Open questions

- Status: Accepted
- Date: 2026-12-25
- Related: ADR-0016, ADR-0005, docs/PRD.md §8

## Context

A few product choices remained unresolved and affected scope or UX. They had to be
answered before or during v1. This record tracks them; each is a candidate for a
follow-up ADR.

## Decision

All open questions are closed with the following working defaults, recorded here
so no silent assumptions remain:

1. **Keep baseline styling** — Retain the reference's rainbow spinner and
   baseline CSS Modules styling for v1; no visual refresh.
2. **Public API acceptable** — `api.lyrics.ovh` is acceptable for v1
   production traffic; no backend proxy or cache required at launch.
3. **Preserve reference copy** — Keep exact reference copy
   (`Oops something went wrong!`, `Artist:`, `Track:`); no copy polish.
4. **Evergreen browsers only** — Target current evergreen browsers; no legacy
   browser support beyond that.
5. **Recent searches deferred** — Defer recent searches to a post-v1 release;
   not in v1 scope.

No further action required unless a follow-up ADR revisits any of these.

## Rationale

Closing the questions prevents silent assumptions and keeps the PRD honest about
what is decided for v1. The defaults match the assumptions already made during
implementation and testing.

## Consequences

- Positive: v1 scope is now fully determined; no open product choices block
  release criteria.
- Positive: implementation and tests already reflect these defaults, so no code
  changes are required to close the questions.
- Negative: any future change to these decisions requires a new ADR or an
  amendment to this one.
