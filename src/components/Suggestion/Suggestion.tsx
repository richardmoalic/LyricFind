import type { Suggestion as SuggestionItem } from "@/types";
import { formatDuration } from "@/utils/formatDuration";
import { sanitizeImageUrl } from "@/utils/imageUrl";
import styles from "@/components/Suggestion/Suggestion.module.css";

interface SuggestionProps {
  suggestions: SuggestionItem[];
  highlightedIndex: number;
  onSelect: (suggestion: SuggestionItem) => void;
  onHighlight: (index: number) => void;
}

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
