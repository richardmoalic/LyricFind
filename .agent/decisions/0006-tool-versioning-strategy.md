# ADR-0006: Tool versioning strategy — three layers, one source each

- Status: Accepted
- Date: 2026-12-20

## Context

LyricFind needs reproducible tool versions across local dev and CI without
drift or duplicate pins. It is a pnpm/Node/TypeScript consumer of `ci-gates`,
which provides a language-agnostic, `mise`-managed scanner baseline.
Application libraries and runtime tooling have different ownership and update
lifecycles, so a single flat pin list would mix concerns.

## Decision

Pin versions in three layers, each with one source of truth:

| Layer | Examples | Owner | Source of truth |
|---|---|---|---|
| Runtime/CLI substrate | Node, pnpm, mise | LyricFind | `mise.toml` + committed `mise.lock` |
| CI/security scanners | gitleaks, trivy, syft, cosign, actionlint, shellcheck | ci-gates | baseline `mise/ci.toml?ref=v1` + `mise.lock` |
| Application dependencies | react, vite, @tanstack/react-query, vitest, playwright, eslint | LyricFind | `package.json` + `pnpm-lock.yaml` |

LyricFind `mise.toml`:

```toml
include = [
  "git::https://github.com/richardmoalic/ci-gates.git//mise/ci.toml?ref=v1",
]

[tools]
node = "24.12.0"
pnpm = "12.15.0"

[settings]
lockfile = true
lockfile_platforms = ["linux-x64", "linux-arm64", "macos-x64", "macos-arm64"]

[tasks."ci:build"]
run = "pnpm run build"
[tasks."ci:test"]
run = "pnpm run test:coverage -- --run"
[tasks."ci:e2e"]
run = "pnpm run test:e2e"
[tasks."ci:lint"]
run = "pnpm run lint"
```

Amended by ADR-0011: `ci:test` now enforces coverage thresholds and `ci:e2e`
runs Playwright in the consumer-owned E2E workflow.

Rules:

- Use the committed `bin/mise` wrapper; never system `mise`.
- Commit `mise.lock` (`./bin/mise lock`).
- Pin runtimes exactly; Renovate bumps them.
- CI installs with `pnpm install --frozen-lockfile`.
- Do not hardcode Node/pnpm versions in workflow YAML.
- Keep `packageManager` in `package.json` (if present) equal to the `mise`
  pnpm pin; do not run Corepack and `mise` pnpm together.
- `.node-version` (if used) is a compatibility shim mirroring the `mise` node pin.

## Rationale

`ci-gates` is language-agnostic (its ADR-0003/0004): it does not bake in Node, so
consumers must declare their runtime. Separating runtime substrate, platform
scanners, and app dependencies keeps each update stream owned and automated
without cross-contamination. Exact pins plus lockfiles give bit-for-bit
reproducibility; Renovate keeps them current.

## Consequences

- Three update surfaces for Renovate: `mise.toml`/`mise.lock`, npm deps, Actions SHAs.
- `pin-lint` rejects floating `?ref=main`/`:latest`; lockfile sync is enforced.
- New runtime tool (e.g., a CLI) → `mise.toml`; new library → `package.json`.
- If `packageManager` is kept in sync with `mise`'s pnpm pin, Renovate manages both.
