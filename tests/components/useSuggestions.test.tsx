/**
 * ==========================================================
 * NAME: useSuggestions.test.tsx
 * TYPE: React hook test suite
 * PURPOSE: Verifies debounce timing, query keys, stale times, cancellation, stale/aborted error filtering, and trim handling.
 * DEPENDENCIES: @tanstack/react-query, @testing-library/react, vitest, @/components/Suggestion/useSuggestions, ../testUtils
 * USE CASES: Regression coverage for suggestion request lifecycle and error state.
 * ==========================================================
 */
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  SUGGEST_DEBOUNCE_MS,
  useSuggestions,
} from "@/components/Suggestion/useSuggestions";
import { createTestQueryClient } from "../testUtils";

const suggestion = {
  artist: "Michael Jackson",
  title: "Thriller",
  cover: "https://example.com/thriller.jpg",
  artistImage: "https://example.com/michael-jackson.jpg",
  duration: 358,
  preview: "https://example.com/preview.mp3",
};

const suggestionPayload = {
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

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  } as Response;
}

function createWrapper() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe("useSuggestions", () => {
  it("does not fetch for whitespace-only terms", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useSuggestions("   "), { wrapper });

    await new Promise((resolve) =>
      setTimeout(resolve, SUGGEST_DEBOUNCE_MS + 20),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current).toEqual({ suggestions: [], error: null });
  });

  it("clears suggestions immediately when the trimmed term is cleared", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const { wrapper } = createWrapper();

    const { result, rerender } = renderHook(
      ({ term }) => useSuggestions(term),
      { initialProps: { term: "Michael" }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.suggestions).toEqual([suggestion]);
    });

    rerender({ term: "   " });

    expect(result.current.suggestions).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the suggestions query key and five-minute stale time", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const { queryClient, wrapper } = createWrapper();

    const { result } = renderHook(() => useSuggestions("Michael"), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.suggestions).toEqual([suggestion]);
    });

    const query = queryClient
      .getQueryCache()
      .find({ queryKey: ["suggestions", "Michael"] });
    expect(query?.queryKey).toEqual(["suggestions", "Michael"]);
    expect(query?.observers[0]?.options.staleTime).toBe(5 * 60 * 1000);
  });

  it("hides an old error immediately when the term changes", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    vi.stubGlobal("fetch", fetchMock);
    const { wrapper } = createWrapper();

    const { result, rerender } = renderHook(
      ({ term }) => useSuggestions(term),
      { initialProps: { term: "Michael" }, wrapper },
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    rerender({ term: "Thriller" });

    expect(result.current.error).toBeNull();
  });

  it("does not expose aborted request errors", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new DOMException("Aborted", "AbortError"));
    vi.stubGlobal("fetch", fetchMock);
    const { queryClient, wrapper } = createWrapper();

    const { result } = renderHook(() => useSuggestions("Michael"), {
      wrapper,
    });

    await waitFor(() => {
      expect(
        queryClient.getQueryState(["suggestions", "Michael"])?.status,
      ).toBe("error");
    });

    expect(result.current.error).toBeNull();
  });
});
