# ADR-0013: Automate WCAG 2.1 AA checks and run E2E across browsers and mobile

- Status: Accepted
- Date: 2026-12-22
- Related: ADR-0004, ADR-0011, ADR-0012

## Context

The application targets evergreen browsers, keyboard operation, WCAG 2.1 AA
contrast, and a usable 320 px layout (PRD §2, §5). Playwright previously ran
only on desktop Chromium, and accessibility was verified manually and through
component tests. The test-strategy follow-ups called for accessibility
automation and cross-browser/mobile E2E coverage.

## Decision

1. Add `@axe-core/playwright` as a lockfile-pinned dev dependency and add
   `playwright/accessibility.spec.ts`.
2. Scan every key UI state with axe-core using WCAG 2.1 AA tags (`wcag2a`,
   `wcag2aa`, `wcag21a`, `wcag21aa`): idle, open suggestions, suggestion error
   alert, loading lyrics, lyrics with metadata, and retryable API error.
3. Fail the test with a violation summary and selectors when axe detects a
   violation; do not suppress or downgrade rules.
4. Run Playwright on five projects: desktop Chromium, Firefox, WebKit, mobile
   Chrome (`Pixel 7`), and mobile Safari (`iPhone 13`). Existing responsive
   tests, including the 320 px overflow check, run on every project.
5. Update the consumer-owned `e2e` workflow to install Chromium, Firefox, and
   WebKit with system dependencies before running `ci:e2e`.
6. Keep `ci-gates` unchanged and continue treating E2E as a consumer-owned
   workflow (ADR-0011).

## Rationale

- Automated axe checks prevent accessibility regressions in visible,
  error, and loading states without relying on manual review alone.
- Mobile device profiles plus desktop Firefox/WebKit cover the evergreen
  engines targeted by the product; 320 px remains the smallest width check.
- Keeping the checks inside `pnpm exec playwright test` / `ci:e2e` avoids a
  separate pipeline and keeps local and CI commands identical.
- The measured local matrix (16 tests × 5 projects = 80 tests) completed in
  about 45 seconds across repeated runs and required no product fixes.

## Consequences

- Positive: accessibility and cross-browser regressions fail deterministically;
  keyboard and announcement behavior remain covered by Vitest/Testing Library
  tests, while axe covers rendered WCAG 2.1 AA rules.
- Negative: the E2E job downloads three browsers and runs five projects, so its
  runtime and install footprint increase. Caching remains a separate follow-up
  after CI timing data is collected.
- Follow-ups: evaluate pnpm/Playwright caching, expand mutation scope, and keep
  manual screen-reader review as a release checklist activity.
- Out of scope: legacy browser support, visual-regression testing, and changes
  to `ci-gates`.
