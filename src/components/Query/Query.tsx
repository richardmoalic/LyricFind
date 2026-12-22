import { useQuery } from "@tanstack/react-query";
import LoadingAnimation from "@/components/LoadingAnimation/LoadingAnimation";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";
import QueryErrorBoundary from "@/components/Query/QueryErrorBoundary";
import type { LyricsResponse } from "@/types";
import {
  ApiError,
  createAbortError,
  createHttpError,
  createInvalidResponseError,
  createMissingDataError,
  createNetworkError,
  isAbortError,
} from "@/utils/errors";
import { formatDuration } from "@/utils/formatDuration";
import { sanitizeImageUrl } from "@/utils/imageUrl";
import styles from "@/components/Query/Query.module.css";

export const LYRICS_API_URL = "https://api.lyrics.ovh/v1/";

interface QueryProps {
  artistName: string;
  trackName: string;
  cover?: string | null;
  artistImage?: string | null;
  duration?: number | null;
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
  } catch (error) {
    if (isAbortError(error)) {
      throw createAbortError(error);
    }
    throw createNetworkError("Failed to fetch lyrics", error);
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw createHttpError(404, "No lyrics found");
    }
    if (response.status === 500) {
      throw createHttpError(500, "Internal Server Error");
    }
    throw createHttpError(response.status, "Failed to fetch lyrics");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (isAbortError(error)) {
      throw createAbortError(error);
    }
    throw createInvalidResponseError("Failed to fetch lyrics", error);
  }

  const lyrics =
    typeof payload === "object" && payload !== null
      ? (payload as { lyrics?: unknown }).lyrics
      : undefined;

  if (typeof lyrics !== "string" || lyrics.trim().length === 0) {
    throw createMissingDataError("Data is missing");
  }

  return { lyrics };
}

function Query({
  artistName,
  trackName,
  cover,
  artistImage,
  duration,
}: QueryProps) {
  const enabled = artistName.length > 0 && trackName.length > 0;

  const { data, isPending, isError, error, refetch } = useQuery<
    LyricsResponse,
    Error
  >({
    queryKey: ["trackLyrics", artistName, trackName],
    queryFn: () => fetchLyrics(artistName, trackName),
    enabled,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const canRetry = !(error instanceof ApiError) || error.retryable;
  const handleRetry = () => {
    void refetch();
  };

  const formattedDuration = formatDuration(duration ?? null);
  const safeCover = sanitizeImageUrl(cover);
  const safeArtistImage = sanitizeImageUrl(artistImage);

  return (
    <QueryErrorBoundary resetKeys={[artistName, trackName]}>
      {!enabled ? null : isPending ? (
        <LoadingAnimation />
      ) : isError ? (
        <ErrorFallback
          error={error}
          onRetry={canRetry ? handleRetry : undefined}
        />
      ) : data ? (
        <section className={styles.result} aria-label="Lyrics result">
          <div className={styles.header}>
            {safeCover ? (
              <img
                className={styles.cover}
                src={safeCover}
                alt={`Cover art for ${trackName} by ${artistName}`}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className={styles.coverPlaceholder} aria-hidden="true">
                ♪
              </div>
            )}
            <div className={styles.trackInfo}>
              <div className={styles.artistRow}>
                {safeArtistImage ? (
                  <img
                    className={styles.artistImage}
                    src={safeArtistImage}
                    alt={`Artist photo of ${artistName}`}
                    width={48}
                    height={48}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <h2>Artist: {artistName}</h2>
              </div>
              <h2>Track: {trackName}</h2>
              {formattedDuration ? (
                <p className={styles.duration}>
                  <span className={styles.durationLabel}>Track length</span>
                  <span className={styles.durationValue}>
                    {formattedDuration}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
          <div className={styles.lyricsSection}>
            <p className={styles.lyrics}>{data.lyrics}</p>
          </div>
        </section>
      ) : null}
    </QueryErrorBoundary>
  );
}

export default Query;
