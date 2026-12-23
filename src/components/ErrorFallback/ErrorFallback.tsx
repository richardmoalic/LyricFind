/**
 * ==========================================================
 * NAME: ErrorFallback.tsx
 * TYPE: React error fallback component
 * PURPOSE: Displays a user-facing error alert with an optional retry action.
 * DEPENDENCIES: @/components/ErrorFallback/ErrorFallback.module.css, @/utils/errors
 * USE CASES: Lyrics query failures and error-boundary fallbacks.
 * ==========================================================
 */
import styles from "@/components/ErrorFallback/ErrorFallback.module.css";
import { getUserMessage } from "@/utils/errors";

/**
 * Props for the ErrorFallback component.
 */
export interface ErrorFallbackProps {
  /** Error value to translate into a user-facing message. */
  error: unknown;
  /** Optional retry action; the retry button is omitted when absent. */
  onRetry?: () => void;
}

/**
 * Displays an accessible error alert with an optional retry button.
 */
function ErrorFallback({ error, onRetry }: ErrorFallbackProps) {
  return (
    <div className={styles.error} role="alert">
      <h2>Oops something went wrong!</h2>
      <p>{getUserMessage(error)}</p>
      {onRetry ? (
        <button className={styles.retryButton} type="button" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export default ErrorFallback;
