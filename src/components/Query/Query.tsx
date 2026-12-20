import { useQuery } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import LoadingAnimation from "@/components/LoadingAnimation/LoadingAnimation";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";
import type { LyricsResponse } from "@/types";
import styles from "@/components/Query/Query.module.css";

export const LYRICS_API_URL = "https://api.lyrics.ovh/v1/";

interface QueryProps {
  artistName: string;
  trackName: string;
  cover?: string | null;
}

async function fetchLyrics(
  artistName: string,
  trackName: string,
): Promise<LyricsResponse> {
  let response: Response;

  try {
    response = await fetch(
      `${LYRICS_API_URL}${encodeURIComponent(artistName)}/${encodeURIComponent(trackName)}`,
    );
  } catch {
    throw new Error("Failed to fetch lyrics");
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("No lyrics found");
    }
    if (response.status === 500) {
      throw new Error("Internal Server Error");
    }
    throw new Error("Failed to fetch lyrics");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Failed to fetch lyrics");
  }

  const lyrics =
    typeof payload === "object" && payload !== null
      ? (payload as { lyrics?: unknown }).lyrics
      : undefined;

  if (typeof lyrics !== "string" || lyrics.trim().length === 0) {
    throw new Error("Data is missing");
  }

  return { lyrics };
}

function Query({ artistName, trackName, cover }: QueryProps) {
  const enabled = artistName.length > 0 && trackName.length > 0;

  const { data, isPending, isError, error } = useQuery<
    LyricsResponse,
    Error
  >({
    queryKey: ["trackLyrics", artistName, trackName],
    queryFn: () => fetchLyrics(artistName, trackName),
    enabled,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      {!enabled ? null : isPending ? (
        <LoadingAnimation />
      ) : isError ? (
        <ErrorFallback error={error} />
      ) : data ? (
        <section className={styles.result} aria-label="Lyrics result">
          {cover ? (
            <img
              className={styles.cover}
              src={cover}
              alt={`Cover art for ${trackName} by ${artistName}`}
            />
          ) : null}
          <h2>Artist: {artistName}</h2>
          <h2>Track: {trackName}</h2>
          <p className={styles.lyrics}>{data.lyrics}</p>
        </section>
      ) : null}
    </ErrorBoundary>
  );
}

export default Query;
