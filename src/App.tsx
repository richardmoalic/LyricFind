/**
 * ==========================================================
 * NAME: App.tsx
 * TYPE: React application shell
 * PURPOSE: Owns active search state and composes the page header, search bar, and lyrics query.
 * DEPENDENCIES: @/components/Query/Query, @/components/SearchBar/SearchBar, @/types, @/utils/handleSearch, @tanstack/react-query, react
 * USE CASES: Submitting a valid search, applying suggestion metadata, and clearing stale errored queries before refetching.
 * ==========================================================
 */
import Query from "@/components/Query/Query";
import SearchBar from "@/components/SearchBar/SearchBar";
import type { Search, TrackMetadata } from "@/types";
import { handleSearch } from "@/utils/handleSearch";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

/**
 * Renders the LyricFind page and coordinates search selection with lyrics queries.
 */
function App() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState<Search | null>(null);
  const [searchVersion, setSearchVersion] = useState(0);

  const handleSearchChange = (
    artist: string,
    song: string,
    metadata: TrackMetadata | null,
  ) => {
    const next = handleSearch(artist, song);
    if (!next) {
      return;
    }

    const queryKey = ["trackLyrics", next.artist, next.song];
    if (queryClient.getQueryState(queryKey)?.status === "error") {
      queryClient.removeQueries({ queryKey, exact: true });
    }

    setSearch({
      ...next,
      cover: metadata?.cover ?? null,
      artistImage: metadata?.artistImage ?? null,
      duration: metadata?.duration ?? null,
    });
    setSearchVersion((version) => version + 1);
  };

  return (
    <main className="wrapper">
      <header className="hero">
        <h1 className="eyebrow">LyricFind</h1>
        <p className="tagline">
          Search a song, pick the right match, and read the lyrics.
        </p>
      </header>
      <SearchBar onSearch={handleSearchChange} />
      {search ? (
        <Query
          key={searchVersion}
          artistName={search.artist}
          trackName={search.song}
          cover={search.cover}
          artistImage={search.artistImage}
          duration={search.duration}
        />
      ) : null}
    </main>
  );
}

export default App;
