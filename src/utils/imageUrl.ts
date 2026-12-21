const ALLOWED_IMAGE_PROTOCOLS: ReadonlySet<string> = new Set([
  "http:",
  "https:",
]);

export function sanitizeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    return ALLOWED_IMAGE_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
