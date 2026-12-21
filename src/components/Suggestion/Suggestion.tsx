import type { Suggestion as SuggestionItem } from "@/types";
import styles from "@/components/Suggestion/Suggestion.module.css";

interface SuggestionProps {
  suggestions: SuggestionItem[];
  highlightedIndex: number;
  onSelect: (suggestion: SuggestionItem) => void;
  onHighlight: (index: number) => void;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "";
  }
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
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
        const isHighlighted = index === highlightedIndex;

        return (
          <li
            key={`${suggestion.artist}-${suggestion.title}-${index}`}
            id={`suggestion-option-${index}`}
            role="option"
            aria-selected={isHighlighted}
            className={
              isHighlighted ? `${styles.option} ${styles.highlighted}` : styles.option
            }
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(suggestion)}
            onMouseEnter={() => onHighlight(index)}
          >
            {suggestion.cover ? (
              <img
                className={styles.cover}
                src={suggestion.cover}
                alt=""
                width={40}
                height={40}
              />
            ) : (
              <span className={styles.coverPlaceholder} aria-hidden="true" />
            )}
            <span className={styles.meta}>
              <span className={styles.title}>{suggestion.title}</span>
              <span className={styles.artist}>{suggestion.artist}</span>
            </span>
            {duration ? <span className={styles.duration}>{duration}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

export default Suggestion;
