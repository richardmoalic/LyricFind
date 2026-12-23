/**
 * ==========================================================
 * NAME: suggestions.ts
 * TYPE: Suggestion API utility module
 * PURPOSE: Fetches `/suggest` results, handles cancellation, and defensively parses Deezer-backed metadata.
 * DEPENDENCIES: @/types, @/utils/imageUrl, @/utils/errors
 * USE CASES: Debounced suggestion lookups, aborting stale requests, and validating untrusted suggestion payloads.
 * ==========================================================
 */
import type { Suggestion } from "@/types";
import { sanitizeImageUrl } from "@/utils/imageUrl";
import {
  createAbortError,
  createHttpError,
  createInvalidResponseError,
  createNetworkError,
  isAbortError,
} from "@/utils/errors";

/** Base URL for the Deezer-backed suggestion endpoint. */
export const SUGGEST_API_URL = "https://api.lyrics.ovh/suggest/";
const MAX_SUGGESTIONS = 10;

interface RawSuggestion {
  title?: unknown;
  artist?: unknown;
  album?: unknown;
  duration?: unknown;
  preview?: unknown;
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function objectValue(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  return value as Record<string, unknown>;
}

/**
 * Defensively parses a `/suggest` JSON payload into at most ten suggestions.
 *
 * @param payload - Untrusted response payload from the suggestion endpoint.
 * @returns Valid, sanitized suggestions; malformed entries are omitted.
 */
export function parseSuggestions(payload: unknown): Suggestion[] {
  const payloadObject = objectValue(payload);
  const data = payloadObject?.data;

  if (!Array.isArray(data)) {
    return [];
  }

  const suggestions: Suggestion[] = [];

  for (const item of data) {
    const raw = objectValue(item) as RawSuggestion | null;
    if (!raw) {
      continue;
    }

    const rawArtist = objectValue(raw.artist);
    const title = nonEmptyString(raw.title);

    if (!rawArtist) {
      continue;
    }

    const artist = nonEmptyString(rawArtist.name);
    if (!artist || !title) {
      continue;
    }

    const rawAlbum = objectValue(raw.album);
    const cover = sanitizeImageUrl(rawAlbum?.cover_big);
    const artistImage = sanitizeImageUrl(rawArtist.picture_medium);
    const duration = Number.isFinite(raw.duration)
      ? (raw.duration as number)
      : null;
    const preview = nonEmptyString(raw.preview);

    suggestions.push({ artist, title, cover, artistImage, duration, preview });

    if (suggestions.length >= MAX_SUGGESTIONS) {
      break;
    }
  }

  return suggestions;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError(signal.reason);
  }
}

/**
 * Fetches suggestion metadata for a search term from the `/suggest` endpoint.
 *
 * @param term - Search term to encode in the request URL.
 * @param signal - Optional abort signal used to cancel stale requests.
 * @returns Parsed suggestions for the term.
 * @throws An `ApiError` when the request is aborted, fails, or returns an invalid response.
 */
export async function fetchSuggestions(
  term: string,
  signal?: AbortSignal,
): Promise<Suggestion[]> {
  throwIfAborted(signal);

  let response: Response;
  const url = `${SUGGEST_API_URL}${encodeURIComponent(term)}`;

  try {
    response = signal ? await fetch(url, { signal }) : await fetch(url);
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw createAbortError(error);
    }
    throw createNetworkError("Failed to fetch suggestions", error);
  }

  throwIfAborted(signal);

  if (!response.ok) {
    throw createHttpError(response.status, "Failed to fetch suggestions");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw createAbortError(error);
    }
    throw createInvalidResponseError("Failed to fetch suggestions", error);
  }

  throwIfAborted(signal);

  return parseSuggestions(payload);
}
