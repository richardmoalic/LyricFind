# ADR-0005: Search-suggestion strategy — `/suggest` for discovery, `/v1` for lyrics

- Status: Accepted
- Date: 2026-12-20

## Context

The previous model only supported a direct two-field
artist/song lookup against `GET /v1/{artist}/{title}`. Users had to know both
fields exactly, there was no discovery path, and there was no catalog metadata.

The lyrics.ovh API exposes a second endpoint, `GET /suggest/{term}`, which
returns Deezer search results: artist name, song title, album cover, duration,
and a 30-second preview MP3. **It contains no lyrics field.** The `/v1` endpoint
is the only source of the lyrics text.

An earlier proposal considered dropping `/v1` and relying solely on `/suggest`.
That was rejected: `/suggest` returns metadata and a preview only, so removing
`/v1` would leave the app unable to show lyrics — its core purpose.

## Decision

Use both endpoints for complementary roles:

- `/suggest/{term}` — search-as-you-type suggestions and metadata (artist,
  title, album cover, duration, preview).
- `/v1/{artist}/{title}` — the lyrics text, fetched after the user selects a
  suggestion or submits the form directly.

Selecting a suggestion prefills the Artist and Song fields; the user then
fetches lyrics via `/v1`. Direct two-field search remains as a fallback.

## Rationale

| Factor | Direct-only (reference) | Suggest + `/v1` (this ADR) |
|---|---|---|
| Discovery | None | Browse/validate against Deezer while typing |
| Error rate | Typos → 404 | Suggestions resolve to real catalog entries |
| Metadata | Lyrics only | Cover, duration, 30s preview |
| Lyrics | `/v1` | `/v1` (unchanged) |
| Complexity | Low | Dropdown + selection + two endpoints |

Suggestion-first improves discovery and adds metadata with no backend, while
`/v1` remains the sole lyrics source. `/suggest` cannot replace `/v1`.

## Consequences

- Positive: better UX, fewer 404s, cover/duration/preview metadata.
- Negative: dropdown UI, debounce, keyboard handling; two third-party
  dependencies (`/suggest` via Deezer, `/v1`).
- A selected suggestion can still 404 on `/v1`; the error fallback remains
  required.
- `/suggest` response is unversioned; parse defensively (`data`, `artist.name`,
  `title`, `album.cover_big`, `artist.picture_medium`, `duration`, `preview`).
- `/suggest` outage degrades suggestions but not direct `/v1` lookup.
