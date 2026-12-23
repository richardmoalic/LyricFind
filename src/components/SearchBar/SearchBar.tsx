/**
 * ==========================================================
 * NAME: SearchBar.tsx
 * TYPE: React search form component
 * PURPOSE: Provides labelled artist/song inputs, debounced suggestions, keyboard navigation, and validated submission.
 * DEPENDENCIES: react, @/components/Suggestion/Suggestion, @/components/Suggestion/SuggestionError, @/components/Suggestion/useSuggestions, @/utils/handleSearch, @/types, @/components/SearchBar/SearchBar.module.css
 * USE CASES: Typing queries for suggestions, selecting a suggestion to prefill metadata, keyboard navigation, and submitting a lyrics search.
 * ==========================================================
 */
import {
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";
import Suggestion from "@/components/Suggestion/Suggestion";
import SuggestionError from "@/components/Suggestion/SuggestionError";
import { useSuggestions } from "@/components/Suggestion/useSuggestions";
import { handleSearch } from "@/utils/handleSearch";
import type {
  Suggestion as SuggestionItem,
  TrackMetadata,
} from "@/types";
import styles from "@/components/SearchBar/SearchBar.module.css";

type ActiveField = "artist" | "song" | null;

/**
 * Props for the SearchBar component.
 */
export interface SearchBarProps {
  /**
   * Called with trimmed artist/song values and optional selected suggestion metadata.
   */
  onSearch: (
    artist: string,
    song: string,
    metadata: TrackMetadata | null,
  ) => void;
}

/**
 * Renders the artist and song search form with debounced suggestions.
 */
function SearchBar({ onSearch }: SearchBarProps) {
  const [artist, setArtist] = useState("");
  const [song, setSong] = useState("");
  const [activeField, setActiveField] = useState<ActiveField>(null);
  const [selectedMetadata, setSelectedMetadata] =
    useState<TrackMetadata | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [dismissed, setDismissed] = useState(false);

  const term =
    activeField === "artist" ? artist : activeField === "song" ? song : "";
  const { suggestions, error: suggestionError } = useSuggestions(term);
  const visibleSuggestionError = dismissed ? null : suggestionError;
  const showSuggestions =
    !dismissed &&
    activeField !== null &&
    suggestions.length > 0 &&
    visibleSuggestionError === null;

  const clearHighlight = () => {
    setHighlightedIndex(-1);
    setDismissed(false);
  };

  const handleArtistChange = (event: ChangeEvent<HTMLInputElement>) => {
    setArtist(event.target.value);
    setActiveField("artist");
    setSelectedMetadata(null);
    clearHighlight();
  };

  const handleSongChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSong(event.target.value);
    setActiveField("song");
    setSelectedMetadata(null);
    clearHighlight();
  };

  const handleFocus = (field: Exclude<ActiveField, null>) => () => {
    setActiveField(field);
    setHighlightedIndex(-1);
    setDismissed(false);
  };

  const handleSelect = (suggestion: SuggestionItem) => {
    setArtist(suggestion.artist);
    setSong(suggestion.title);
    setSelectedMetadata({
      cover: suggestion.cover,
      artistImage: suggestion.artistImage,
      duration: suggestion.duration,
    });
    setActiveField(null);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const next = handleSearch(artist, song);
    if (!next) {
      return;
    }

    onSearch(next.artist, next.song, selectedMetadata);
    setArtist("");
    setSong("");
    setSelectedMetadata(null);
    setActiveField(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (suggestions.length > 0 || visibleSuggestionError !== null) {
        event.preventDefault();
        setDismissed(true);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      if (suggestions.length === 0 || visibleSuggestionError !== null) {
        return;
      }
      event.preventDefault();
      if (dismissed) {
        setDismissed(false);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex(
          (current) => (current + 1) % suggestions.length,
        );
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (suggestions.length === 0 || visibleSuggestionError !== null) {
        return;
      }
      event.preventDefault();
      if (dismissed) {
        setDismissed(false);
        setHighlightedIndex(suggestions.length - 1);
      } else {
        setHighlightedIndex((current) =>
          current <= 0 ? suggestions.length - 1 : current - 1,
        );
      }
      return;
    }

    if (
      event.key === "Enter" &&
      showSuggestions &&
      highlightedIndex >= 0 &&
      highlightedIndex < suggestions.length
    ) {
      event.preventDefault();
      const suggestion = suggestions[highlightedIndex];
      if (suggestion) {
        handleSelect(suggestion);
      }
    }
  };

  const comboboxProps = (field: Exclude<ActiveField, null>) => {
    const expanded = showSuggestions && activeField === field;
    return {
      role: "combobox" as const,
      "aria-autocomplete": "list" as const,
      "aria-expanded": expanded,
      ...(expanded
        ? {
            "aria-controls": "suggestion-list",
            "aria-activedescendant":
              highlightedIndex >= 0 && highlightedIndex < suggestions.length
                ? `suggestion-option-${highlightedIndex}`
                : undefined,
          }
        : {}),
    };
  };

  return (
    <div className={styles.searchContainer}>
      <form
        className={styles.searchForm}
        aria-label="Lyrics search"
        onSubmit={handleSubmit}
      >
        <label htmlFor="artist-name">Artist name</label>
        <input
          id="artist-name"
          name="artist-name"
          type="text"
          placeholder="michael jackson"
          autoComplete="off"
          spellCheck={false}
          value={artist}
          onChange={handleArtistChange}
          onFocus={handleFocus("artist")}
          onKeyDown={handleKeyDown}
          {...comboboxProps("artist")}
        />
        <label htmlFor="song-name">Song name</label>
        <input
          id="song-name"
          name="song-name"
          type="text"
          placeholder="thriller"
          autoComplete="off"
          spellCheck={false}
          value={song}
          onChange={handleSongChange}
          onFocus={handleFocus("song")}
          onKeyDown={handleKeyDown}
          {...comboboxProps("song")}
        />
        <button type="submit">Search</button>
      </form>
      {visibleSuggestionError ? (
        <SuggestionError error={visibleSuggestionError} />
      ) : showSuggestions ? (
        <Suggestion
          suggestions={suggestions}
          highlightedIndex={highlightedIndex}
          onSelect={handleSelect}
          onHighlight={setHighlightedIndex}
        />
      ) : null}
    </div>
  );
}

export default SearchBar;
