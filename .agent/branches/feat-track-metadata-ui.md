# feat/track-metadata-ui — task list

## Scope

Carry the Deezer track metadata already available from `/suggest` into the
selected result and refresh the UI:

- parse `artist.picture_medium` alongside the existing album cover, duration,
  and preview fields;
- pass the selected cover, artist image, and duration through the search state
  into the lyrics result;
- render the artist image and a formatted track duration on the result card;
- refine the search, suggestion, loading, error, and result presentation while
  preserving labels, roles, keyboard behavior, and the 320 px layout.

Out of scope: preview playback, new API endpoints, auth, favorites/history,
and deep-linkable results.

## Tasks

- [x] Extend the suggestion and search types with artist image and duration.
- [x] Parse `artist.picture_medium` defensively and add unit coverage.
- [x] Thread selected metadata through `SearchBar`, `App`, and `Query`.
- [x] Add a shared duration formatter and result metadata UI.
- [x] Refine the visual hierarchy, spacing, focus states, and responsive CSS.
- [x] Update component and Playwright coverage for image and duration.
- [x] Run typecheck, lint, unit tests, build, and Playwright e2e.

## Checks

- [x] `pnpm exec tsc --noEmit`
- [x] `pnpm run lint`
- [x] `pnpm test -- --run`
- [x] `pnpm run build`
- [x] `pnpm exec playwright test`

## Follow-ups

- Confirm Deezer image URLs remain reachable over HTTPS in deployment.
- Consider showing the 30-second preview only if playback enters scope.
- Merge PR #4 after required checks pass.

## History snapshot

- Base: `main` at `4c7f566` (`docs: record app implementation merge status`)
- Branch: `feat/track-metadata-ui`
- Commits:
  - `83efd59` `feat: show track duration and artist image in results`
  - `docs: record track metadata UI branch status` (this commit)
- Status: all app gates green locally; branch pushed to
  `origin/feat/track-metadata-ui`; PR #4 required checks green and ready to
  squash-merge.
