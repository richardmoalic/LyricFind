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
- [ ] Commit, push, open PR, and verify CI

## Checks

- [x] `./bin/mise run lint:typos` — passed
- [x] `git diff --check` — passed

## Follow-ups

- PR remains open for explicit user review before merge under the documented
  solo-project policy.

## History snapshot

- Base: `main` at `5d7cc4e` (`docs: record merged responsive and mutation PRs (#17)`)
- Branch: `docs/solo-review-policy`
- Commits on branch: pending
- Status: documentation updated; checks pending
