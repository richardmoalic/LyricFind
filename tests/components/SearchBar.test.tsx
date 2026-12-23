/**
 * ==========================================================
 * NAME: SearchBar.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies labelled inputs, suggestion dropdown and prefill, metadata submission, invalid submits, and image handling.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, vitest, @/components/SearchBar/SearchBar, ../testUtils
 * USE CASES: Regression coverage for SearchBar form behavior and suggestion selection.
 * ==========================================================
 */
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SearchBar from "@/components/SearchBar/SearchBar";
import { renderWithQueryClient } from "../testUtils";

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

const twoSuggestionPayload = {
  data: [
    ...suggestionPayload.data,
    {
      title: "Beat It",
      artist: {
        name: "Michael Jackson",
        picture_medium: "https://example.com/michael-jackson.jpg",
      },
      album: { cover_big: "https://example.com/beat-it.jpg" },
      duration: 259,
      preview: "https://example.com/beat-it.mp3",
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

describe("SearchBar", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ data: [] })),
    );
  });

  it("renders labelled inputs and a submit button", () => {
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    expect(screen.getByLabelText(/artist name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/song name/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^search$/i })).toBeInTheDocument();
  });

  it("submits trimmed values and clears both fields", async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    const songInput = screen.getByLabelText(/song name/i);
    await user.type(artistInput, "  Michael Jackson  ");
    await user.type(songInput, "  Thriller  ");
    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(onSearch).toHaveBeenCalledWith(
      "Michael Jackson",
      "Thriller",
      null,
    );
    expect(artistInput).toHaveValue("");
    expect(songInput).toHaveValue("");
  });

  it("ignores an invalid submit and keeps entered values", async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "   ");
    await user.click(screen.getByRole("button", { name: /^search$/i }));

    expect(onSearch).not.toHaveBeenCalled();
    expect(artistInput).toHaveValue("   ");
  });

  it("submits when Enter is pressed in an input", async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    await user.type(screen.getByLabelText(/artist name/i), "Michael Jackson");
    await user.type(screen.getByLabelText(/song name/i), "Thriller{Enter}");

    expect(onSearch).toHaveBeenCalledWith(
      "Michael Jackson",
      "Thriller",
      null,
    );
  });

  it("debounces suggestions and prefills fields on selection", async () => {
    const onSearch = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    const songInput = screen.getByLabelText(/song name/i);
    await user.type(artistInput, "Michael");

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.lyrics.ovh/suggest/Michael",
      { signal: expect.any(AbortSignal) },
    );
    expect(screen.getByText("Thriller")).toBeInTheDocument();

    await user.click(screen.getByRole("option", { name: /Thriller/ }));

    expect(artistInput).toHaveValue("Michael Jackson");
    expect(songInput).toHaveValue("Thriller");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(onSearch).toHaveBeenCalledWith(
      "Michael Jackson",
      "Thriller",
      {
        cover: "https://example.com/thriller.jpg",
        artistImage: "https://example.com/michael-jackson.jpg",
        duration: 358,
      },
    );
  });

  it("navigates suggestions with the keyboard and selects with Enter", async () => {
    const onSearch = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: /Thriller/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.keyboard("{Enter}");
    expect(artistInput).toHaveValue("Michael Jackson");
    expect(screen.getByLabelText(/song name/i)).toHaveValue("Thriller");
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes the suggestion dropdown with Escape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    await user.type(screen.getByLabelText(/artist name/i), "Michael");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("ignores navigation and Escape when no suggestions or error exist", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.click(artistInput);
    await user.keyboard("{ArrowDown}{ArrowUp}{Escape}");

    expect(artistInput).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("wraps keyboard navigation and exposes the active descendant", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(twoSuggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");

    expect(artistInput).toHaveAttribute("aria-expanded", "true");
    expect(artistInput).not.toHaveAttribute("aria-activedescendant");

    const thriller = screen.getByRole("option", { name: /Thriller/ });
    const beatIt = screen.getByRole("option", { name: /Beat It/ });

    await user.keyboard("{ArrowDown}");
    expect(thriller).toHaveAttribute("aria-selected", "true");
    expect(artistInput).toHaveAttribute(
      "aria-activedescendant",
      "suggestion-option-0",
    );

    await user.keyboard("{ArrowDown}");
    expect(beatIt).toHaveAttribute("aria-selected", "true");
    expect(artistInput).toHaveAttribute(
      "aria-activedescendant",
      "suggestion-option-1",
    );

    await user.keyboard("{ArrowDown}");
    expect(thriller).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowUp}");
    expect(beatIt).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowUp}");
    expect(thriller).toHaveAttribute("aria-selected", "true");
  });

  it("reopens a dismissed suggestion list with ArrowDown or ArrowUp", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(twoSuggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: /Thriller/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(artistInput).toHaveAttribute(
      "aria-activedescendant",
      "suggestion-option-0",
    );

    await user.keyboard("{Escape}");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: /Beat It/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(artistInput).toHaveAttribute(
      "aria-activedescendant",
      "suggestion-option-1",
    );
  });

  it("does not select when Enter is pressed without a highlighted option", async () => {
    const onSearch = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(suggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");

    await user.keyboard("{Enter}");

    expect(onSearch).not.toHaveBeenCalled();
    expect(artistInput).toHaveValue("Michael");
    expect(screen.getByLabelText(/song name/i)).toHaveValue("");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("shows an alert when suggestions fail and keeps direct search usable", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    vi.stubGlobal("fetch", fetchMock);
    const onSearch = vi.fn();
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to fetch suggestions");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.keyboard("{ArrowDown}{ArrowUp}");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/song name/i), "Thriller");
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(onSearch).toHaveBeenCalledWith("Michael", "Thriller", null);
  });

  it("clears a suggestion error when a later term succeeds", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/Michael")) {
        return Promise.resolve({ ok: false, status: 503 });
      }
      return Promise.resolve(jsonResponse(suggestionPayload));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to fetch suggestions",
    );

    await user.clear(artistInput);
    await user.type(artistInput, "Thriller");

    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels an in-flight suggestion request when the term changes", async () => {
    let firstSignal: AbortSignal | undefined;
    const fetchMock = vi.fn(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/Michael")) {
          firstSignal = init?.signal ?? undefined;
          return new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(
                new DOMException("The operation was aborted.", "AbortError"),
              );
            });
          });
        }
        return Promise.resolve(jsonResponse({ data: [] }));
      },
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await waitFor(() => {
      expect(firstSignal).toBeDefined();
    });
    expect(firstSignal?.aborted).toBe(false);

    await user.type(artistInput, " Jackson");
    await waitFor(() => {
      expect(firstSignal?.aborted).toBe(true);
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels an in-flight suggestion request when SearchBar unmounts", async () => {
    let signal: AbortSignal | undefined;
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          signal = init?.signal ?? undefined;
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("The operation was aborted.", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { unmount } = renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    await user.type(screen.getByLabelText(/artist name/i), "Michael");
    await waitFor(() => {
      expect(signal).toBeDefined();
    });
    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });
});
