/**
 * ==========================================================
 * NAME: types.ts
 * TYPE: Shared domain types
 * PURPOSE: Defines the search, track metadata, lyrics response, and suggestion contracts shared across the app.
 * DEPENDENCIES: none
 * USE CASES: Typing search submissions, `/v1` lyrics payloads, and `/suggest` suggestion metadata.
 * ==========================================================
 */
/**
 * Track metadata returned with suggestion results and carried into a lyrics search.
 */
export interface TrackMetadata {
  /** Sanitized URL of the album cover, or `null` when unavailable. */
  cover: string | null;
  /** Sanitized URL of the artist image, or `null` when unavailable. */
  artistImage: string | null;
  /** Track length in seconds, or `null` when unavailable. */
  duration: number | null;
}

/**
 * Trimmed artist and song values for a lyrics lookup, with optional suggestion metadata.
 */
export interface Search {
  /** Trimmed artist name submitted by the user. */
  artist: string;
  /** Trimmed song title submitted by the user. */
  song: string;
  /** Optional album cover URL from a selected suggestion. */
  cover?: string | null;
  /** Optional artist image URL from a selected suggestion. */
  artistImage?: string | null;
  /** Optional track length in seconds from a selected suggestion. */
  duration?: number | null;
}

/**
 * Payload returned by the lyrics `/v1` endpoint.
 */
export interface LyricsResponse {
  /** Plain-text lyrics returned by the provider. */
  lyrics: string;
}

/**
 * Suggestion metadata discovered from the `/suggest` endpoint.
 */
export interface Suggestion extends TrackMetadata {
  /** Name of the matching artist. */
  artist: string;
  /** Title of the matching track. */
  title: string;
  /** Optional 30-second preview URL supplied by the provider. */
  preview: string | null;
}
