import styles from "@/components/ErrorFallback/ErrorFallback.module.css";
import { getUserMessage } from "@/utils/errors";

interface ErrorFallbackProps {
  error: unknown;
}

function ErrorFallback({ error }: ErrorFallbackProps) {
  return (
    <div className={styles.error} role="alert">
      <h2>Oops something went wrong!</h2>
      <p>{getUserMessage(error)}</p>
    </div>
  );
}

export default ErrorFallback;
