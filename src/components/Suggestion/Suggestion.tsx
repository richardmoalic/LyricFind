/**
 * ==========================================================
 * NAME: Suggestion.tsx
 * TYPE: React suggestion list component
 * PURPOSE: Renders a keyboard-accessible listbox of suggestion options with sanitized artwork and duration metadata.
 * DEPENDENCIES: @/types, @/utils/formatDuration, @/utils/imageUrl, @/components/Suggestion/Suggestion.module.css
 * USE CASES: Displaying `/suggest` matches, highlighting options, and selecting a suggestion.
 * ==========================================================
 */
import type { Suggestion as SuggestionItem } from "@/types";
import { formatDuration } from "@/utils/formatDuration";
import { sanitizeImageUrl } from "@/utils/imageUrl";
import styles from "@/components/Suggestion/Suggestion.module.css";

/**
 * Props for the Suggestion component.
 */
export interface SuggestionProps {
  /** Suggestion options to render. */
  suggestions: SuggestionItem[];
  /** Index of the keyboard-highlighted option, or `-1` when none is active. */
  highlightedIndex: number;
  /** Called when the user selects a suggestion. */
  onSelect: (suggestion: SuggestionItem) => void;
  /** Called with the newly highlighted option index. */
  onHighlight: (index: number) => void;
}

/**
 * Renders suggestions as an accessible listbox with sanitized artwork and metadata.
 */
function Suggestion({
  suggestions,
  highlightedIndex,
  onSelect,
  onHighlight,
}: SuggestionProps) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <ul
      id="suggestion-list"
      className={styles.list}
      role="listbox"
      aria-label="Suggestions"
    >
      {suggestions.map((suggestion, index) => {
        const duration = formatDuration(suggestion.duration);
        const cover = sanitizeImageUrl(suggestion.cover);
        const artistImage = sanitizeImageUrl(suggestion.artistImage);
        const isHighlighted = index === highlightedIndex;

        return (
          <li
            key={`${suggestion.artist}-${suggestion.title}-${index}`}
            id={`suggestion-option-${index}`}
            role="option"
            aria-selected={isHighlighted}
            className={
              isHighlighted
                ? `${styles.option} ${styles.highlighted}`
                : styles.option
            }
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(suggestion)}
            onMouseEnter={() => onHighlight(index)}
          >
            {cover ? (
              <img
                className={styles.cover}
                src={cover}
                alt=""
                width={44}
                height={44}
                loading="lazy"
              />
            ) : (
              <span className={styles.coverPlaceholder} aria-hidden="true">
                ♪
              </span>
            )}
            <span className={styles.meta}>
              <span className={styles.title}>{suggestion.title}</span>
              <span className={styles.artistRow}>
                {artistImage ? (
                  <img
                    className={styles.artistAvatar}
                    src={artistImage}
                    alt=""
                    width={20}
                    height={20}
                    loading="lazy"
                  />
                ) : null}
                <span className={styles.artist}>{suggestion.artist}</span>
              </span>
            </span>
            {duration ? (
              <span
                className={styles.duration}
                aria-label={`Track length ${duration}`}
              >
                {duration}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default Suggestion;
