import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import SearchBar from "@/components/SearchBar/SearchBar";
import Query from "@/components/Query/Query";
import { handleSearch } from "@/utils/handleSearch";
import type { Search, TrackMetadata } from "@/types";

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
        <p className="eyebrow">LyricFind</p>
        <h1>Lyrics</h1>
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
