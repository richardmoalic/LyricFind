/**
 * ==========================================================
 * NAME: SearchBarInteractions.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies keyboard navigation, Escape dismissal, suggestion error alerts, debounce, stale-response cancellation, and ARIA combobox behavior.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, vitest, @/components/SearchBar/SearchBar, ../testUtils
 * USE CASES: Regression coverage for SearchBar interactions and accessibility semantics.
 * ==========================================================
 */
import { act, createEvent, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

function blurActiveElement() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

describe("SearchBar interactions", () => {
  it("exposes combobox state and disables spellcheck", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(suggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    const songInput = screen.getByLabelText(/song name/i);
    expect(artistInput).toHaveAttribute("spellcheck", "false");
    expect(songInput).toHaveAttribute("spellcheck", "false");
    expect(artistInput).toHaveAttribute("aria-expanded", "false");
    expect(songInput).toHaveAttribute("aria-expanded", "false");
    expect(artistInput).not.toHaveAttribute("aria-controls");

    await user.type(artistInput, "Michael");
    const listbox = await screen.findByRole("listbox");
    expect(artistInput).toHaveAttribute("aria-expanded", "true");
    expect(artistInput).toHaveAttribute("aria-controls", listbox.id);
    expect(songInput).toHaveAttribute("aria-expanded", "false");
    expect(songInput).not.toHaveAttribute("aria-controls");
  });

  it.each([
    { label: /artist name/i, field: "artist" },
    { label: /song name/i, field: "song" },
  ])(
    "opens $field suggestions again when focusing the prefilled field",
    async ({ label, field }) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(jsonResponse(twoSuggestionPayload)),
      );
      const user = userEvent.setup();
      renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

      const artistInput = screen.getByLabelText(/artist name/i);
      await user.type(artistInput, "Michael");
      await screen.findByRole("listbox");
      await user.click(screen.getByRole("option", { name: /Thriller/ }));

      blurActiveElement();
      const targetInput = screen.getByLabelText(label);
      const otherInput =
        field === "artist"
          ? screen.getByLabelText(/song name/i)
          : screen.getByLabelText(/artist name/i);
      await user.click(targetInput);

      await screen.findByRole("listbox");
      expect(targetInput).toHaveAttribute("aria-expanded", "true");
      expect(targetInput).toHaveAttribute("aria-controls");
      expect(otherInput).toHaveAttribute("aria-expanded", "false");
    },
  );

  it("clears highlighted state and metadata when editing a prefilled field", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(twoSuggestionPayload)),
    );
    const user = userEvent.setup();
    const onSearch = vi.fn();

    for (const { label, expectedSearch } of [
      {
        label: /artist name/i,
        expectedSearch: ["Michael Jackson Extra", "Thriller", null],
      },
      {
        label: /song name/i,
        expectedSearch: ["Michael Jackson", "Thriller Extra", null],
      },
    ] as const) {
      const { unmount } = renderWithQueryClient(
        <SearchBar onSearch={onSearch} />,
      );
      const artistInput = screen.getByLabelText(/artist name/i);
      await user.type(artistInput, "Michael");
      await screen.findByRole("listbox");
      await user.click(screen.getByRole("option", { name: /Thriller/ }));

      blurActiveElement();
      const targetInput = screen.getByLabelText(label);
      await user.click(targetInput);
      await screen.findByRole("listbox");
      await user.keyboard("{ArrowDown}");
      expect(targetInput).toHaveAttribute("aria-activedescendant");

      await user.type(targetInput, " Extra");

      expect(targetInput).not.toHaveAttribute("aria-activedescendant");
      expect(
        screen
          .getAllByRole("option")
          .some((option) => option.getAttribute("aria-selected") === "true"),
      ).toBe(false);

      await user.click(screen.getByRole("button", { name: /^search$/i }));
      expect(onSearch).toHaveBeenLastCalledWith(...expectedSearch);
      onSearch.mockClear();
      unmount();
    }
  });

  it("does not fetch suggestions while no field is active after selection", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(suggestionPayload));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    await user.type(screen.getByLabelText(/artist name/i), "Michael");
    await screen.findByRole("listbox");
    await user.click(screen.getByRole("option", { name: /Thriller/ }));

    fetchMock.mockClear();
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rewrites metadata on a later direct search after a selected result", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/Michael")) {
        return Promise.resolve(jsonResponse(suggestionPayload));
      }
      return Promise.resolve(jsonResponse({ data: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const onSearch = vi.fn();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");
    await user.click(screen.getByRole("option", { name: /Thriller/ }));
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(onSearch).toHaveBeenLastCalledWith(
      "Michael Jackson",
      "Thriller",
      {
        cover: "https://example.com/thriller.jpg",
        artistImage: "https://example.com/michael-jackson.jpg",
        duration: 358,
      },
    );

    await user.type(artistInput, "New Artist");
    await user.type(screen.getByLabelText(/song name/i), "New Song");
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(onSearch).toHaveBeenLastCalledWith("New Artist", "New Song", null);
  });

  it("prevents default on form submission and ignores invalid input", () => {
    const onSearch = vi.fn();
    renderWithQueryClient(<SearchBar onSearch={onSearch} />);
    const form = screen.getByRole("form", { name: /lyrics search/i });

    const submitEvent = createEvent.submit(form);
    fireEvent(form, submitEvent);

    expect(submitEvent.defaultPrevented).toBe(true);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("handles Escape before suggestions arrive and only prevents default when needed", async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    const pendingResponse = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn(() => pendingResponse);
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");

    const earlyEscape = createEvent.keyDown(artistInput, { key: "Escape" });
    fireEvent(artistInput, earlyEscape);
    expect(earlyEscape.defaultPrevented).toBe(false);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    resolveFetch?.(jsonResponse(suggestionPayload));
    await screen.findByRole("listbox");

    const visibleEscape = createEvent.keyDown(artistInput, { key: "Escape" });
    fireEvent(artistInput, visibleEscape);
    expect(visibleEscape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("reopens suggestions by focus after Escape and clears highlighted state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(twoSuggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    blurActiveElement();
    await user.click(artistInput);

    await screen.findByRole("listbox");
    expect(artistInput).not.toHaveAttribute("aria-activedescendant");
    expect(
      screen
        .getAllByRole("option")
        .some((option) => option.getAttribute("aria-selected") === "true"),
    ).toBe(false);
  });

  it("does not hijack navigation or Enter keys outside valid suggestion actions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse(suggestionPayload)),
    );
    const user = userEvent.setup();
    renderWithQueryClient(<SearchBar onSearch={vi.fn()} />);

    const artistInput = screen.getByLabelText(/artist name/i);
    for (const key of ["ArrowDown", "ArrowUp", "Enter", "Escape"]) {
      const event = createEvent.keyDown(artistInput, { key });
      fireEvent(artistInput, event);
      expect(event.defaultPrevented).toBe(false);
    }

    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");

    const enterWithoutHighlight = createEvent.keyDown(artistInput, {
      key: "Enter",
    });
    fireEvent(artistInput, enterWithoutHighlight);
    expect(enterWithoutHighlight.defaultPrevented).toBe(false);

    await user.keyboard("{ArrowDown}");
    const otherKey = createEvent.keyDown(artistInput, { key: "x" });
    fireEvent(artistInput, otherKey);
    expect(otherKey.defaultPrevented).toBe(false);
    expect(artistInput).toHaveValue("Michael");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    for (const key of ["ArrowDown", "ArrowUp"]) {
      const event = createEvent.keyDown(artistInput, { key });
      fireEvent(artistInput, event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it("hides a list when a background refetch fails while retaining data", async () => {
    let shouldFail = false;
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        shouldFail
          ? ({ ok: false, status: 503 } as Response)
          : jsonResponse(twoSuggestionPayload),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { queryClient } = renderWithQueryClient(
      <SearchBar onSearch={vi.fn()} />,
    );

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}");

    shouldFail = true;
    await act(async () => {
      await queryClient.refetchQueries({
        queryKey: ["suggestions", "Michael"],
      });
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to fetch suggestions",
    );
    expect(
      queryClient.getQueryData(["suggestions", "Michael"]),
    ).toHaveLength(2);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(artistInput).toHaveAttribute("aria-expanded", "false");

    for (const key of ["ArrowDown", "ArrowUp"]) {
      const event = createEvent.keyDown(artistInput, { key });
      fireEvent(artistInput, event);
      expect(event.defaultPrevented).toBe(false);
    }

    const enter = createEvent.keyDown(artistInput, { key: "Enter" });
    fireEvent(artistInput, enter);
    expect(enter.defaultPrevented).toBe(false);
    expect(artistInput).toHaveValue("Michael");
  });

  it("drops active descendants and Enter actions when results shrink", async () => {
    let payload = twoSuggestionPayload;
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(payload)));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { queryClient } = renderWithQueryClient(
      <SearchBar onSearch={vi.fn()} />,
    );

    const artistInput = screen.getByLabelText(/artist name/i);
    await user.type(artistInput, "Michael");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(artistInput).toHaveAttribute(
      "aria-activedescendant",
      "suggestion-option-1",
    );

    payload = suggestionPayload;
    await act(async () => {
      await queryClient.invalidateQueries({
        queryKey: ["suggestions", "Michael"],
      });
    });

    await waitFor(() => {
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });
    expect(artistInput).not.toHaveAttribute("aria-activedescendant");

    const event = createEvent.keyDown(artistInput, { key: "Enter" });
    fireEvent(artistInput, event);
    expect(event.defaultPrevented).toBe(false);
  });
});
