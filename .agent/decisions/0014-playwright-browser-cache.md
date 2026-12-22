# ADR-0014: Cache Playwright browsers in the consumer E2E workflow

- Status: Accepted
- Date: 2026-12-22
- Related: ADR-0006, ADR-0011, ADR-0013

## Context

ADR-0011 deferred CI caching until timing measurements justified cache keys.
After adding cross-browser and mobile Playwright projects (ADR-0013), the
consumer `e2e` workflow on PR #12 measured:

- Total E2E job: **1m37s** (latest run; 1m59s on the first run).
- Install Playwright browsers (Chromium, Firefox, WebKit plus system deps):
  **48s**.
- Run Playwright tests: **37s**.
- Install locked tools: **4s**.
- Install dependencies: **2s**.

Playwright browser download/installation dominates the job, while dependency
installation is already fast enough that a pnpm store cache would add
complexity without meaningful benefit.

## Decision

1. Add an `actions/cache` step pinned to the full SHA for `v6.1.0` in the
   consumer `e2e` workflow.
2. Cache `~/.cache/ms-playwright` with an exact key composed from runner OS,
   runner architecture, and `hashFiles('pnpm-lock.yaml', '.github/workflows/e2e.yml')`.
   Do not use restore keys, so stale browser sets are not restored after a
   dependency or browser-list change.
3. Always install Playwright system dependencies with
   `playwright install-deps chromium firefox webkit`; OS packages are not part
   of the user cache and must remain deterministic on hosted runners.
4. Install browser binaries with `playwright install chromium firefox webkit`
   only when the exact cache key misses (`cache-hit != 'true'`).
5. Do not cache pnpm dependencies/stores, and do not change `ci-gates` or the
   mutation workflow.

## Validation

PR #13 measured both cache paths:

- Cache-miss run: **2m08s** total; restore **1s**, system dependencies **46s**,
  browser install **17s**, Playwright tests **41s**, cache save **6s**.
- Cache-hit rerun: **1m53s** total; restore **9s**, system dependencies **47s**,
  browser install skipped, Playwright tests **42s**.
- The hit skipped 17s of browser installation at the cost of a 9s restore
  (about 8s net), while always-run system dependencies and tests dominate the
  job. Compared with the pre-cache 1m37s-1m59s baseline, job-level variance is
  dominated by runner and apt timing; the cache benefit is modest but real.

## Rationale

- The 48s browser setup is the largest single E2E step, so avoiding repeated
  downloads on cache hits produces a measurable improvement.
- Hashing both the lockfile and the `e2e` workflow ensures a Playwright upgrade
  or browser-list change produces a new cache key while docs-only changes keep
  the existing cache.
- Splitting system dependency installation from browser installation lets the
  workflow always satisfy OS requirements while skipping only the cached
  binaries.

## Consequences

- Positive: cache hits skip browser downloads/install (17s) against a 9s
  restore; cache misses behave like the previous workflow and populate the
  cache for later runs.
- Negative: cache storage adds a small workflow step and cache entries are
  invalidated whenever the lockfile or `e2e` workflow changes.
- Follow-ups: expand mutation scope, investigate remaining Stryker survivors,
  and keep system dependency installation out of user caches.
- Out of scope: caching pnpm stores, caching root-owned system packages, and
  changing `ci-gates`.
