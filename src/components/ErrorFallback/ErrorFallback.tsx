import styles from "@/components/ErrorFallback/ErrorFallback.module.css";
import { getUserMessage } from "@/utils/errors";

interface ErrorFallbackProps {
  error: unknown;
  onRetry?: () => void;
}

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
