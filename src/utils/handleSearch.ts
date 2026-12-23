/**
 * ==========================================================
 * NAME: handleSearch.ts
 * TYPE: Search validation utility module
 * PURPOSE: Trims and validates artist and song inputs before a lyrics search is submitted.
 * DEPENDENCIES: @/types
 * USE CASES: Guarding form submission and normalizing valid search values.
 * ==========================================================
 */
import type { Search } from "@/types";

/**
 * Trims and validates artist and song input.
 *
 * @param artist - Raw artist input from the search form.
 * @param song - Raw song input from the search form.
 * @returns A normalized search, or `null` when either field is empty after trimming.
 */
export function handleSearch(artist: string, song: string): Search | null {
  const trimmedArtist = artist.trim();
  const trimmedSong = song.trim();

  if (!trimmedArtist || !trimmedSong) {
    return null;
  }

  return { artist: trimmedArtist, song: trimmedSong };
}
