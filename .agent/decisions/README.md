# Architecture Decision Records

Authoritative record of accepted architecture and project-convention decisions
for LyricFind. Read the relevant ADR before implementing a change; do not
silently contradict an accepted ADR. To change a decision, propose an amendment
or a superseding ADR first.

## Format

Each record uses: Title, Status (`Proposed` · `Accepted` · `Superseded` ·
`Deprecated`), Date, Context, Decision, Rationale, Consequences. One file per
decision: `NNNN-kebab-title.md`.

## Index

| ADR | Title | Status |
|---|---|---|
| [0001](0001-ci-gates-adoption.md) | Adopt `ci-gates` reusable CI/CD platform | Accepted |
| [0002](0002-reference-implementation-corrections.md) | Reference implementation corrections and file mapping | Accepted |
| [0003](0003-risk-register.md) | Risk register | Accepted |
| [0004](0004-open-questions.md) | Open questions | Accepted |
| [0005](0005-search-suggestion-strategy.md) | Search-suggestion strategy — `/suggest` for discovery, `/v1` for lyrics | Accepted |
| [0006](0006-tool-versioning-strategy.md) | Tool versioning strategy — three layers, one source each | Accepted |
| [0007](0007-api-error-classification.md) | Centralized API error classification and cancellation-safe handling | Accepted |
| [0008](0008-suggestion-cancellation-error-ui.md) | Suggestion request cancellation and suggestion error state | Accepted |
| [0009](0009-image-url-scheme-validation.md) | Untrusted image URL scheme validation | Accepted |
| [0010](0010-error-boundary-reset-retry.md) | Error-boundary reset and retry affordance | Accepted |
| [0011](0011-coverage-gate-and-e2e-workflow.md) | Enforce coverage in `ci:test` and run E2E in consumer CI | Accepted |
| [0012](0012-mutation-testing.md) | Add scheduled mutation testing with StrykerJS | Accepted |
| [0013](0013-accessibility-browser-e2e.md) | Automate WCAG 2.1 AA checks and run E2E across browsers and mobile | Accepted |
| [0014](0014-playwright-browser-cache.md) | Cache Playwright browsers in the consumer E2E workflow | Accepted |
| [0015](0015-diff-scoped-pr-mutation.md) | Run diff-scoped mutation testing on pull requests | Accepted |
| [0016](0016-responsive-ui-ux.md) | Responsive UI/UX baseline for v1 | Accepted |
| [0017](0017-expand-mutation-scope.md) | Expand mutation testing to React components and close survivor gaps | Accepted |
| [0018](0018-typedoc-and-file-header-doc-block.md) | Introduce TypeDoc and standardized file-header-doc-block | Accepted |
