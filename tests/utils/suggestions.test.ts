import { describe, expect, it, vi } from "vitest";
import {
  fetchSuggestions,
  parseSuggestions,
  SUGGEST_API_URL,
} from "@/utils/suggestions";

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

  it("rejects when the suggestion request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    await expect(fetchSuggestions("Thriller")).rejects.toThrow(
      "Failed to fetch suggestions",
    );
  });
});
