import styles from "@/components/LoadingAnimation/LoadingAnimation.module.css";

function LoadingAnimation() {
  return (
    <div className={styles.spinnerContainer} role="status" aria-live="polite">
      <div className={styles.spinner} aria-hidden="true" />
      <div className={styles.spinnerInner} aria-hidden="true" />
      <div className={styles.text}>Loading...</div>
    </div>
  );
}

export default LoadingAnimation;
