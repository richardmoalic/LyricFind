import type { Suggestion } from "@/types";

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

export function parseSuggestions(payload: unknown): Suggestion[] {
  if (typeof payload !== "object" || payload === null) {
    return [];
  }

  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data)) {
    return [];
  }

  const suggestions: Suggestion[] = [];

  for (const item of data) {
    if (typeof item !== "object" || item === null) {
      continue;
    }

    const raw = item as RawSuggestion;
    const artist =
      typeof raw.artist === "object" && raw.artist !== null
        ? nonEmptyString((raw.artist as { name?: unknown }).name)
        : null;
    const title = nonEmptyString(raw.title);

    if (!artist || !title) {
      continue;
    }

    const cover =
      typeof raw.album === "object" && raw.album !== null
        ? nonEmptyString((raw.album as { cover_big?: unknown }).cover_big)
        : null;
    const duration =
      typeof raw.duration === "number" && Number.isFinite(raw.duration)
        ? raw.duration
        : null;
    const preview = nonEmptyString(raw.preview);

    suggestions.push({ artist, title, cover, duration, preview });

    if (suggestions.length >= MAX_SUGGESTIONS) {
      break;
    }
  }

  return suggestions;
}

export async function fetchSuggestions(term: string): Promise<Suggestion[]> {
  const response = await fetch(
    `${SUGGEST_API_URL}${encodeURIComponent(term)}`,
  );

  if (!response.ok) {
    throw new Error("Failed to fetch suggestions");
  }

  return parseSuggestions(await response.json());
}
