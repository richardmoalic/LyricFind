# docs/solo-review-policy — task list

## Scope

- Document that this solo project does not enforce an approving-review count in
  branch protection, but every PR requires explicit user review before merge.
- Tell coding agents to leave PRs open and never self-merge.

Out of scope:

- Changing CI checks, merge strategy, or product behavior.
- Creating a v1 release or tag.

## Tasks

- [x] Update `AGENTS.md` review-before-merge policy
- [x] Run docs checks
- [x] Commit, push, and open PR

## Checks

- [x] `./bin/mise run lint:typos` — passed
- [x] `git diff --check` — passed

## Follow-ups

- PR #19 remains open for explicit user review before merge under the
  documented solo-project policy; do not self-merge.

## History snapshot

- Base: `main` at `5d7cc4e` (`docs: record merged responsive and mutation PRs (#17)`)
- Branch: `docs/solo-review-policy`
- Commits on branch: `ba9f643ef749b1b8cad4c36d8ea122d817675a0c` (`docs: document solo-project review before merge policy`) + snapshot refresh
- PR: [#19](https://github.com/richardmoalic/LyricFind/pull/19) — open, awaiting explicit user review before merge
- CI: quality, build, scan, secret-scan, Trivy, and mutation passed on `ba9f643ef749b1b8cad4c36d8ea122d817675a0c`; e2e refreshed with the snapshot commit
- Policy: branch protection uses `required_approving_review_count: 0`; explicit user review remains required by documented solo-project policy; no v1 release created
