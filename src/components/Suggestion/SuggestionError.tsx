import styles from "@/components/Suggestion/Suggestion.module.css";
import { getUserMessage } from "@/utils/errors";

interface SuggestionErrorProps {
  error: unknown;
}

function SuggestionError({ error }: SuggestionErrorProps) {
  return (
    <div className={styles.error} role="alert">
      <p>{getUserMessage(error)}</p>
    </div>
  );
}

export default SuggestionError;
