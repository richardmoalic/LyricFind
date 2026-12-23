/**
 * ==========================================================
 * NAME: SuggestionError.tsx
 * TYPE: React suggestion error component
 * PURPOSE: Renders a non-blocking alert for suggestion lookup failures.
 * DEPENDENCIES: @/components/Suggestion/Suggestion.module.css, @/utils/errors
 * USE CASES: Suggestion request failures while keeping direct search usable.
 * ==========================================================
 */
import styles from "@/components/Suggestion/Suggestion.module.css";
import { getUserMessage } from "@/utils/errors";

/**
 * Props for the SuggestionError component.
 */
export interface SuggestionErrorProps {
  /** Error value to translate into a user-facing message. */
  error: unknown;
}

/**
 * Displays a non-blocking alert when suggestion lookup fails.
 */
function SuggestionError({ error }: SuggestionErrorProps) {
  return (
    <div className={styles.error} role="alert">
      <p>{getUserMessage(error)}</p>
    </div>
  );
}

export default SuggestionError;
