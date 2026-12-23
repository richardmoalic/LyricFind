/**
 * ==========================================================
 * NAME: App.test.tsx
 * TYPE: React integration test suite
 * PURPOSE: Verifies end-to-end App search, suggestion prefill, loading/success/error states, retry, image safety, and invalid submits with mocked fetch.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, vitest, @/App, ../testUtils
 * USE CASES: Regression coverage for the full search-to-lyrics user flow.
 * ==========================================================
 */
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "@/App";
import { renderWithQueryClient } from "../testUtils";

const suggestion = {
  title: "Thriller",
  artist: {
    name: "Michael Jackson",
    picture_medium: "https://example.com/michael-jackson.jpg",
  },
  album: { cover_big: "https://example.com/thriller.jpg" },
  duration: 358,
  preview: "https://example.com/preview.mp3",
};

function jsonResponse(
  body: unknown,
  options: { ok?: boolean; status?: number } = {},
): Response {
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: async () => body,
  } as Response;
}

async function searchFor(
  user: ReturnType<typeof userEvent.setup>,
  artist: string,
  song: string,
) {
  const artistInput = screen.getByLabelText(/artist name/i);
  const songInput = screen.getByLabelText(/song name/i);

  if (artist) {
    await user.clear(artistInput);
    await user.type(artistInput, artist);
  }
  if (song) {
    await user.clear(songInput);
    await user.type(songInput, song);
  }
  await user.click(screen.getByRole("button", { name: /^search$/i }));
}

describe("App", () => {
  it("renders only the heading and empty form on first load", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<App />);

    expect(screen.getByRole("heading", { name: "LyricFind" })).toBeInTheDocument();
    expect(screen.getByLabelText(/artist name/i)).toHaveValue("");
    expect(screen.getByLabelText(/song name/i)).toHaveValue("");
    expect(screen.queryByRole("region", { name: "Lyrics result" })).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows lyrics for a valid search and clears the fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ lyrics: "Some lyrics" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Michael Jackson", "Thriller");

    expect(await screen.findByText("Artist: Michael Jackson")).toBeInTheDocument();
    expect(screen.getByText("Track: Thriller")).toBeInTheDocument();
    expect(screen.getByText("Some lyrics")).toBeInTheDocument();
    expect(screen.getByLabelText(/artist name/i)).toHaveValue("");
    expect(screen.getByLabelText(/song name/i)).toHaveValue("");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.lyrics.ovh/v1/Michael%20Jackson/Thriller",
    );
  });

  it("preserves the previous result on an invalid submit", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ lyrics: "Some lyrics" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();

    const lyricsCalls = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes("/v1/"))
        .length;
    expect(lyricsCalls()).toBe(1);

    await user.type(screen.getByLabelText(/artist name/i), "Only Artist");
    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(screen.getByText("Some lyrics")).toBeInTheDocument();
    expect(lyricsCalls()).toBe(1);
  });

  it("clears a previous error after a new valid search", async () => {
    let lyricsCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/v1/")) {
        lyricsCalls += 1;
        if (lyricsCalls === 1) {
          return Promise.resolve(jsonResponse({}, { ok: false, status: 404 }));
        }
        return Promise.resolve(jsonResponse({ lyrics: "Some lyrics" }));
      }
      return Promise.resolve(jsonResponse({ data: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Unknown", "Unknown");
    expect(await screen.findByText("No lyrics found")).toBeInTheDocument();

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    expect(screen.queryByText("No lyrics found")).not.toBeInTheDocument();
  });

  it("recovers from a retryable lyrics error with Try again", async () => {
    let lyricsCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/v1/")) {
        lyricsCalls += 1;
        if (lyricsCalls === 1) {
          return Promise.resolve(jsonResponse({}, { ok: false, status: 500 }));
        }
        return Promise.resolve(jsonResponse({ lyrics: "Recovered lyrics" }));
      }
      return Promise.resolve(jsonResponse({ data: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Internal Server Error")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Recovered lyrics")).toBeInTheDocument();
    expect(screen.queryByText("Internal Server Error")).not.toBeInTheDocument();
  });

  it("refetches when retrying the same search after an error", async () => {
    let lyricsCalls = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/v1/")) {
        lyricsCalls += 1;
        if (lyricsCalls === 1) {
          return Promise.resolve(jsonResponse({}, { ok: false, status: 500 }));
        }
        return Promise.resolve(jsonResponse({ lyrics: "Recovered lyrics" }));
      }
      return Promise.resolve(jsonResponse({ data: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Internal Server Error")).toBeInTheDocument();

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Recovered lyrics")).toBeInTheDocument();
    expect(screen.queryByText("Internal Server Error")).not.toBeInTheDocument();
  });

  it("serves a repeated successful search from the query cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ lyrics: "Cached lyrics" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await searchFor(user, "Michael Jackson", "Thriller");
    expect(await screen.findByText("Cached lyrics")).toBeInTheDocument();

    await searchFor(user, "Michael Jackson", "Thriller");
    await waitFor(() => {
      expect(screen.getByLabelText(/artist name/i)).toHaveValue("");
    });
    expect(screen.getByText("Cached lyrics")).toBeInTheDocument();

    const lyricsCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes("/v1/"),
    );
    expect(lyricsCalls).toHaveLength(1);
  });

  it("prefills from suggestions and shows cover art for the selected track", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("https://api.lyrics.ovh/suggest/")) {
        return Promise.resolve(jsonResponse({ data: [suggestion] }));
      }
      if (url.startsWith("https://api.lyrics.ovh/v1/")) {
        return Promise.resolve(jsonResponse({ lyrics: "Some lyrics" }));
      }
      return Promise.resolve(jsonResponse({}, { ok: false, status: 404 }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await user.type(screen.getByLabelText(/song name/i), "thril");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: /Thriller/ }));

    expect(screen.getByLabelText(/artist name/i)).toHaveValue("Michael Jackson");
    expect(screen.getByLabelText(/song name/i)).toHaveValue("Thriller");

    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Cover art for Thriller by Michael Jackson",
      }),
    ).toHaveAttribute("src", "https://example.com/thriller.jpg");
    expect(
      screen.getByRole("img", {
        name: "Artist photo of Michael Jackson",
      }),
    ).toHaveAttribute("src", "https://example.com/michael-jackson.jpg");
    expect(screen.getByText("Track length")).toBeInTheDocument();
    expect(screen.getByText("5:58")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.lyrics.ovh/v1/Michael%20Jackson/Thriller",
    );
  });

  it("ignores unsafe suggestion image URLs after selection", async () => {
    const unsafeSuggestion = {
      ...suggestion,
      artist: {
        name: "Michael Jackson",
        picture_medium: "javascript:alert(1)",
      },
      album: { cover_big: "data:image/svg+xml,%3Csvg/%3E" },
    };
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("https://api.lyrics.ovh/suggest/")) {
        return Promise.resolve(jsonResponse({ data: [unsafeSuggestion] }));
      }
      return Promise.resolve(jsonResponse({ lyrics: "Some lyrics" }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<App />);

    await user.type(screen.getByLabelText(/song name/i), "thril");
    const option = await screen.findByRole("option", { name: /Thriller/ });
    expect(option.querySelectorAll("img")).toHaveLength(0);
    await user.click(option);

    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    expect(
      screen.queryByRole("img", {
        name: "Cover art for Thriller by Michael Jackson",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Artist photo of Michael Jackson" }),
    ).not.toBeInTheDocument();
  });
});
