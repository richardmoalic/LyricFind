/**
 * ==========================================================
 * NAME: imageUrl.ts
 * TYPE: Image URL validation utility module
 * PURPOSE: Accepts only trimmed HTTP(S) image URLs and rejects unsafe or malformed schemes.
 * DEPENDENCIES: none
 * USE CASES: Sanitizing untrusted cover and artist image URLs before rendering.
 * ==========================================================
 */
const ALLOWED_IMAGE_PROTOCOLS: ReadonlySet<string> = new Set([
  "http:",
  "https:",
]);

/**
 * Validates and normalizes an untrusted image URL.
 *
 * @param value - Untrusted image URL value from API data.
 * @returns A normalized `http:` or `https:` URL, or `null` when invalid or unsafe.
 */
export function sanitizeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  try {
    const url = new URL(trimmed);
    return ALLOWED_IMAGE_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
