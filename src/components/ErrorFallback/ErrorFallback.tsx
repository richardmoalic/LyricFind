import styles from "@/components/ErrorFallback/ErrorFallback.module.css";

interface ErrorFallbackProps {
  error: unknown;
}

function messageFromError(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string" && error.length > 0) {
    return error;
  }
  return "Something went wrong";
}

function ErrorFallback({ error }: ErrorFallbackProps) {
  return (
    <div className={styles.error} role="alert">
      <h2>Oops something went wrong!</h2>
      <p>{messageFromError(error)}</p>
    </div>
  );
}

export default ErrorFallback;
