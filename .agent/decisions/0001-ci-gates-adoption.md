# ADR-0001: Adopt `ci-gates` reusable CI/CD platform

- Status: Accepted
- Date: 2026-12-20

## Context

The reference app has no CI/CD. The TypeScript rebuild needs a reproducible,
gated pipeline for type-check, lint, unit tests, e2e tests, production build, and
secret/vulnerability scanning. `ci-gates` v1.0.0
(`/home/ricardo/projects/docker/ci-gates`) is available and provides a
`mise`-managed locked tool baseline, reusable GitHub Actions workflows pinned to
`@v1`, and blocking security gates.

## Decision

LyricFind is a **non-container** consumer of `ci-gates`. It adopts the platform
with a thin workflow, a baseline-including `mise.toml`, a committed `mise.lock`,
and the `bin/mise` wrapper. It uses `pipeline-noncontainer.yml@v1`
(`quality → secret-scan → build → scan`). LyricFind owns only its runtime,
build/test logic, and `ci:*` tasks; it never copies gate scripts or hardcodes
tool versions.

Entry workflow (`.github/workflows/ci.yml`):
```yaml
name: ci
on: { pull_request: {}, push: { branches: [main] } }
permissions: {}
jobs:
  ci:
    permissions: { actions: read, contents: read, security-events: write }
    uses: richardmoalic/ci-gates/.github/workflows/pipeline-noncontainer.yml@v1
```

`mise.toml` tasks: `ci:build` → `pnpm run build`, `ci:test` →
`pnpm run test:coverage -- --run` (amended by ADR-0011), `ci:lint` →
`pnpm run lint`, and `ci:e2e` → `pnpm run test:e2e` (ADR-0011); baseline
included via `git::https://github.com/richardmoalic/ci-gates.git//mise/ci.toml?ref=v1`.
Runtime tools (Node, pnpm) are declared in LyricFind's own `mise.toml` — see
ADR-0006 for the three-layer tool-versioning model.

## Rationale

Reusing `ci-gates` gives reproducible, supply-chain-secure gates without
duplicating platform logic. Pinning to `@v1` plus a locked tool baseline keeps
local and CI identical across architectures.

## Consequences

- LyricFind tracks `ci-gates` releases via Renovate and `mise.lock`.
- ADR-0011 extends this decision with a consumer-owned E2E workflow; the shared
  `ci-gates` pipeline remains unchanged.
- Container publishing (attest/verify/publish) is out of scope; adopting it
  later requires `pipeline.yml@v1` and `packages`/`id-token` permissions.
- Read `ci-gates` ADRs before changing adopted pipeline behavior.
