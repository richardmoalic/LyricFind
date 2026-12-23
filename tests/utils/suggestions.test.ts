/**
 * ==========================================================
 * NAME: suggestions.test.ts
 * TYPE: Utility unit test suite
 * PURPOSE: Verifies Deezer-backed payload parsing, JSON validation, HTTP/network/abort error mapping, and URL encoding.
 * DEPENDENCIES: vitest, @/utils/errors, @/utils/suggestions
 * USE CASES: Regression coverage for suggestion fetching and defensive parsing.
 * ==========================================================
 */
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/utils/errors";
import {
  fetchSuggestions,
  parseSuggestions,
  SUGGEST_API_URL,
} from "@/utils/suggestions";

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected promise to reject");
}

describe("parseSuggestions", () => {
  it("maps a valid Deezer suggestion payload", () => {
    const payload = {
      data: [
        {
          title: "Thriller",
          artist: {
            name: "Michael Jackson",
            picture_medium: "https://example.com/michael-jackson.jpg",
          },
          album: { cover_big: "https://example.com/thriller.jpg" },
          duration: 358,
          preview: "https://example.com/preview.mp3",
        },
      ],
    };

    expect(parseSuggestions(payload)).toEqual([
      {
        artist: "Michael Jackson",
        title: "Thriller",
        cover: "https://example.com/thriller.jpg",
        artistImage: "https://example.com/michael-jackson.jpg",
        duration: 358,
        preview: "https://example.com/preview.mp3",
      },
    ]);
  });

  it("ignores malformed entries and non-array data", () => {
    expect(parseSuggestions(null)).toEqual([]);
    expect(parseSuggestions({ data: "not-an-array" })).toEqual([]);
    expect(
      parseSuggestions({
        data: [
          null,
          "invalid",
          { title: "No artist" },
          { artist: { name: "No title" } },
          { title: "Valid", artist: { name: "Artist" } },
        ],
      }),
    ).toEqual([
      {
        artist: "Artist",
        title: "Valid",
        cover: null,
        artistImage: null,
        duration: null,
        preview: null,
      },
    ]);
  });

  it("trims non-empty text fields", () => {
    expect(
      parseSuggestions({
        data: [
          {
            title: "  Thriller  ",
            artist: { name: "  Michael Jackson  " },
          },
        ],
      }),
    ).toEqual([
      {
        artist: "Michael Jackson",
        title: "Thriller",
        cover: null,
        artistImage: null,
        duration: null,
        preview: null,
      },
    ]);
  });

  it("drops blank text fields and invalid durations", () => {
    expect(
      parseSuggestions({
        data: [
          { title: "   ", artist: { name: "Michael Jackson" } },
          { title: "Beat It", artist: { name: "   " } },
          { title: "Thriller", artist: { name: "Michael Jackson" }, duration: "358" },
          {
            title: "Billie Jean",
            artist: { name: "Michael Jackson" },
            duration: Number.NaN,
          },
          {
            title: "Smooth Criminal",
            artist: { name: "Michael Jackson" },
            duration: Number.POSITIVE_INFINITY,
          },
        ],
      }).map(({ title, duration }) => ({ title, duration })),
    ).toEqual([
      { title: "Thriller", duration: null },
      { title: "Billie Jean", duration: null },
      { title: "Smooth Criminal", duration: null },
    ]);
  });

  it("drops image URLs with unsupported schemes", () => {
    const payload = {
      data: [
        {
          title: "Thriller",
          artist: {
            name: "Michael Jackson",
            picture_medium: "javascript:alert(1)",
          },
          album: { cover_big: "data:image/svg+xml,%3Csvg/%3E" },
          duration: 358,
          preview: "https://example.com/preview.mp3",
        },
        {
          title: "Beat It",
          artist: {
            name: "Michael Jackson",
            picture_medium: "http://example.com/artist.jpg",
          },
          album: { cover_big: "https://example.com/cover.jpg" },
        },
      ],
    };

    expect(parseSuggestions(payload)).toEqual([
      {
        artist: "Michael Jackson",
        title: "Thriller",
        cover: null,
        artistImage: null,
        duration: 358,
        preview: "https://example.com/preview.mp3",
      },
      {
        artist: "Michael Jackson",
        title: "Beat It",
        cover: "https://example.com/cover.jpg",
        artistImage: "http://example.com/artist.jpg",
        duration: null,
        preview: null,
      },
    ]);
  });

  it("caps suggestions at ten entries", () => {
    const data = Array.from({ length: 12 }, (_, index) => ({
      title: `Track ${index}`,
      artist: { name: "Artist" },
    }));

    expect(parseSuggestions({ data })).toHaveLength(10);
  });
});

describe("fetchSuggestions", () => {
  it("encodes the search term", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchSuggestions("AC/DC & Co");

    expect(fetchMock).toHaveBeenCalledWith(
      `${SUGGEST_API_URL}AC%2FDC%20%26%20Co`,
    );
  });

  it("passes the abort signal to fetch", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchSuggestions("Thriller", controller.signal);

    expect(fetchMock).toHaveBeenCalledWith(`${SUGGEST_API_URL}Thriller`, {
      signal: controller.signal,
    });
  });

  it("rejects without fetching when the signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const error = await captureError(
      fetchSuggestions("Thriller", controller.signal),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects when the suggestion request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    await expect(fetchSuggestions("Thriller")).rejects.toThrow(
      "Failed to fetch suggestions",
    );
  });

  it("classifies HTTP failures with status metadata", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    const error = await captureError(fetchSuggestions("Thriller"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "service-unavailable",
      status: 503,
      retryable: true,
    });
    expect((error as ApiError).message).toBe("Failed to fetch suggestions");
  });

  it("classifies network failures as retryable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    const error = await captureError(fetchSuggestions("Thriller"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "network",
      status: null,
      retryable: true,
    });
    expect((error as ApiError).message).toBe("Failed to fetch suggestions");
  });

  it("classifies malformed JSON responses as invalid responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token");
        },
      }),
    );

    const error = await captureError(fetchSuggestions("Thriller"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "invalid-response",
      status: null,
      retryable: false,
    });
    expect((error as ApiError).message).toBe("Failed to fetch suggestions");
  });

  it("preserves cancellation raised while reading the response body", async () => {
    const abortError = new DOMException(
      "The operation was aborted.",
      "AbortError",
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw abortError;
        },
      }),
    );

    const error = await captureError(fetchSuggestions("Thriller"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
    expect((error as ApiError).message).toBe("Request was cancelled");
    expect((error as ApiError).cause).toBe(abortError);
  });

  it("rejects when aborted after the fetch resolves", async () => {
    const controller = new AbortController();
    const json = vi.fn(async () => ({ data: [] }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => {
        controller.abort();
        return {
          ok: true,
          status: 200,
          json,
        };
      }),
    );

    const error = await captureError(
      fetchSuggestions("Thriller", controller.signal),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
    expect(json).not.toHaveBeenCalled();
  });

  it("rejects when aborted while reading the response body", async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          controller.abort();
          return { data: [] };
        },
      }),
    );

    const error = await captureError(
      fetchSuggestions("Thriller", controller.signal),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
  });

  it("preserves cancellation without reporting a fetch failure", async () => {
    const abortError = new DOMException(
      "The operation was aborted.",
      "AbortError",
    );
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

    const error = await captureError(fetchSuggestions("Thriller"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: "aborted",
      status: null,
      retryable: false,
    });
    expect((error as ApiError).message).toBe("Request was cancelled");
    expect((error as ApiError).cause).toBe(abortError);
  });
});
