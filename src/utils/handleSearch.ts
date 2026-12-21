import type { Search } from "@/types";

export function handleSearch(artist: string, song: string): Search | null {
  const trimmedArtist = artist.trim();
  const trimmedSong = song.trim();

  if (!trimmedArtist || !trimmedSong) {
    return null;
  }

  return { artist: trimmedArtist, song: trimmedSong };
}
