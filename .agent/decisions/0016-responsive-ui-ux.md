# ADR-0016: Responsive UI/UX baseline for v1

- Status: Accepted
- Date: 2026-12-22
- Related: ADR-0013, PRD §5, PRD §7, PRD §8

## Context

LyricFind targets a usable layout from 320 px through desktop, keyboard and
touch operation, and WCAG 2.1 AA contrast. The existing layout already stacked
the result header on narrow screens and had a 320 px overflow smoke test, but
it did not explicitly protect mobile safe areas or dynamic viewport height,
some controls were below the 44 px touch-target guideline, hover feedback could
stick on touch devices, and the 320 px check covered only the success state.

A v1 release must not be created until responsive UI/UX is implemented and
verified, and the release itself requires explicit user permission.

## Decision

1. Keep the single-column centered layout, fluid spacing and typography, and
   the existing `<= 560 px` result-header stack; preserve wrapping for long
   artist, track, and lyrics text without horizontal overflow.
2. Honor mobile safe areas with `viewport-fit=cover`, safe-area-aware root
   horizontal padding, light color scheme, theme-color metadata, and a
   `100dvh` body height fallback so mobile browser chrome does not clip layout.
3. Ensure primary controls meet touch-target sizing: inputs, retry buttons, and
   suggestion options are at least 44 px; the search button is at least 48 px.
   Keep inputs at a 1 rem font size, use `touch-action: manipulation`, and
   provide active/focus feedback. Apply hover-only styling behind
   `@media (hover: hover)`.
4. Constrain the suggestion dropdown with
   `max-height: min(360px, 55dvh)` and `overscroll-behavior: contain`, and keep
   placeholder text at readable contrast.
5. Add `playwright/responsive.spec.ts`, run against all five browser/mobile
   projects, asserting no horizontal overflow at 320 px across idle, open
   suggestions, loading, lyrics with metadata, suggestion-error, and retryable
   error states, plus 44 px minimum touch targets for primary controls.
   Existing axe-core WCAG 2.1 AA scans and unit/component tests remain
   required.

## Rationale

- Safe-area and dynamic-viewport handling prevent clipped or squeezed layouts
  on notched and mobile-browser-chrome devices without changing desktop design.
- Touch-target, hover-media, and focus/active improvements address concrete
  mobile interaction issues without adding dependencies or a design-system
  rewrite.
- State-by-state overflow coverage catches regressions in error and loading
  layouts, not just the happy path.

## Consequences

- Positive: responsive behavior is explicit, testable across engines/projects,
  and safer on touch devices; release gating is documented.
- Negative: viewport-size assertions add a small amount of E2E runtime and CSS
  relies on modern `env()`, `min()`, and `dvh` support (with fallbacks) in the
  supported evergreen browsers.
- Out of scope: creating a v1 tag/release, new product features, and changing
  pipeline, coverage, or mutation thresholds. The v1 release remains blocked
  until the release checklist is verified and the user explicitly approves it.
