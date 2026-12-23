/**
 * ==========================================================
 * NAME: LoadingAnimation.tsx
 * TYPE: React loading indicator component
 * PURPOSE: Announces a polite loading status while lyrics are being fetched.
 * DEPENDENCIES: @/components/LoadingAnimation/LoadingAnimation.module.css
 * USE CASES: Pending lyrics query state.
 * ==========================================================
 */
import styles from "@/components/LoadingAnimation/LoadingAnimation.module.css";

/**
 * Renders a polite loading status while lyrics are fetched.
 */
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
