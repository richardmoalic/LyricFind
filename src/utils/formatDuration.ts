/**
 * ==========================================================
 * NAME: formatDuration.ts
 * TYPE: Formatting utility module
 * PURPOSE: Converts durations in seconds into minutes-and-seconds display strings.
 * DEPENDENCIES: none
 * USE CASES: Rendering track length metadata in result and suggestion views.
 * ==========================================================
 */
/**
 * Formats a duration in seconds as `M:SS`, flooring fractional seconds.
 *
 * @param seconds - Duration in seconds, or `null` when unknown.
 * @returns The formatted duration, or an empty string for missing, negative, or non-finite values.
 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "";
  }

  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds % 60;

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}
