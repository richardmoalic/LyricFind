/**
 * ==========================================================
 * NAME: Query.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies encoded `/v1` requests, loading/success/error states, metadata sanitization, retries, and cancellation.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, @tanstack/react-query, vitest, @/components/Query/Query, ../testUtils
 * USE CASES: Regression coverage for Query fetching, rendering, and error classification.
 * ==========================================================
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import Query from "@/components/Query/Query";
import {
  createTestQueryClient,
  renderWithQueryClient,
} from "../testUtils";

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

describe("Query", () => {
  it("stays idle without fetching when a field is empty", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { container } = renderWithQueryClient(
      <Query artistName="Michael Jackson" trackName="" />,
    );

    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stays idle without fetching when the artist is empty", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { container } = renderWithQueryClient(
      <Query artistName="" trackName="Thriller" />,
    );

    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("encodes URL segments and renders lyrics with line breaks", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        lyrics: "It's close to midnight\nSomething evil's lurking in the dark",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { queryClient } = renderWithQueryClient(
      <Query artistName="AC/DC & Co" trackName="Back in Black?" />,
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();

    expect(
      await screen.findByText("Artist: AC/DC & Co"),
    ).toBeInTheDocument();
    expect(screen.getByText("Track: Back in Black?")).toBeInTheDocument();
    expect(screen.getByText(/It's close to midnight/).textContent).toContain(
      "\n",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.lyrics.ovh/v1/AC%2FDC%20%26%20Co/Back%20in%20Black%3F",
    );
    expect(
      queryClient.getQueryData([
        "trackLyrics",
        "AC/DC & Co",
        "Back in Black?",
      ]),
    ).toEqual({
      lyrics: "It's close to midnight\nSomething evil's lurking in the dark",
    });
  });

  it("renders cover art when provided", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ lyrics: "Some lyrics" })),
    );

    renderWithQueryClient(
      <Query
        artistName="Michael Jackson"
        trackName="Thriller"
        cover="https://example.com/thriller.jpg"
      />,
    );

    expect(
      await screen.findByRole("img", {
        name: "Cover art for Thriller by Michael Jackson",
      }),
    ).toHaveAttribute("src", "https://example.com/thriller.jpg");
  });

  it("renders artist image and formatted track duration when provided", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ lyrics: "Some lyrics" })),
    );

    renderWithQueryClient(
      <Query
        artistName="Michael Jackson"
        trackName="Billie Jean"
        artistImage="https://example.com/michael-jackson.jpg"
        duration={293}
      />,
    );

    expect(
      await screen.findByRole("img", {
        name: "Artist photo of Michael Jackson",
      }),
    ).toHaveAttribute("src", "https://example.com/michael-jackson.jpg");
    expect(screen.getByText("Track length")).toBeInTheDocument();
    expect(screen.getByText("4:53")).toBeInTheDocument();
  });

  it("does not render unsafe cover or artist image URLs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ lyrics: "Some lyrics" })),
    );

    const { container } = renderWithQueryClient(
      <Query
        artistName="Michael Jackson"
        trackName="Thriller"
        cover="javascript:alert(1)"
        artistImage="data:image/svg+xml,%3Csvg/%3E"
      />,
    );

    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByText("♪")).toBeInTheDocument();
  });

  it("maps a 404 response to No lyrics found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, { ok: false, status: 404 })),
    );

    renderWithQueryClient(
      <Query artistName="Unknown" trackName="Unknown" />,
    );

    expect(
      await screen.findByText("Oops something went wrong!"),
    ).toBeInTheDocument();
    expect(screen.getByText("No lyrics found")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("retries a retryable failure when Try again is clicked", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { ok: false, status: 500 }))
      .mockResolvedValueOnce(jsonResponse({ lyrics: "Recovered lyrics" }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    renderWithQueryClient(
      <Query artistName="Michael Jackson" trackName="Thriller" />,
    );

    expect(await screen.findByText("Internal Server Error")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Recovered lyrics")).toBeInTheDocument();
    expect(screen.queryByText("Internal Server Error")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("maps a 500 response to Internal Server Error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, { ok: false, status: 500 })),
    );

    renderWithQueryClient(
      <Query artistName="Error" trackName="Server Error" />,
    );

    expect(await screen.findByText("Internal Server Error")).toBeInTheDocument();
  });

  it("maps other non-OK responses to Failed to fetch lyrics", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, { ok: false, status: 403 })),
    );

    renderWithQueryClient(<Query artistName="Forbidden" trackName="Song" />);

    expect(await screen.findByText("Failed to fetch lyrics")).toBeInTheDocument();
  });

  it.each([400, 429, 502, 503, 504])(
    "maps HTTP %i to the generic failure message",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(jsonResponse({}, { ok: false, status })),
      );

      renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

      expect(
        await screen.findByText("Failed to fetch lyrics"),
      ).toBeInTheDocument();
    },
  );

  it("does not map an aborted request to Failed to fetch lyrics", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new DOMException("The operation was aborted.", "AbortError"),
      ),
    );

    renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.queryByText("Failed to fetch lyrics")).not.toBeInTheDocument();
  });

  it("maps network failures to Failed to fetch lyrics", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    renderWithQueryClient(<Query artistName="Offline" trackName="Song" />);

    expect(await screen.findByText("Failed to fetch lyrics")).toBeInTheDocument();
  });

  it("maps malformed JSON to Failed to fetch lyrics", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError("Unexpected token");
        },
      } as unknown as Response),
    );

    renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

    expect(await screen.findByText("Failed to fetch lyrics")).toBeInTheDocument();
  });

  it("preserves an abort raised while reading the response body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => {
          throw new DOMException("The operation was aborted.", "AbortError");
        },
      }),
    );

    renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
    expect(screen.queryByText("Failed to fetch lyrics")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("maps missing lyrics to Data is missing", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));

    renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

    expect(await screen.findByText("Data is missing")).toBeInTheDocument();
  });

  it("maps whitespace-only lyrics to Data is missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ lyrics: "  \n\t " })),
    );

    renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

    expect(await screen.findByText("Data is missing")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it.each([null, "Some lyrics"])(
    "maps non-object JSON payload %j to Data is missing",
    async (payload) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(payload)));

      renderWithQueryClient(<Query artistName="Artist" trackName="Song" />);

      expect(await screen.findByText("Data is missing")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Try again" }),
      ).not.toBeInTheDocument();
    },
  );

  it("clears a previous error when the query key changes", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/Unknown/Unknown")) {
        return Promise.resolve(jsonResponse({}, { ok: false, status: 404 }));
      }
      return Promise.resolve(jsonResponse({ lyrics: "Some lyrics" }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const queryClient = createTestQueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Unknown" trackName="Unknown" />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("No lyrics found")).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Michael Jackson" trackName="Thriller" />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    expect(screen.queryByText("No lyrics found")).not.toBeInTheDocument();
  });

  it("caches successful results by query key", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ lyrics: "Some lyrics" }));
    vi.stubGlobal("fetch", fetchMock);

    const queryClient = createTestQueryClient();
    const firstRender = render(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Michael Jackson" trackName="Thriller" />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Some lyrics")).toBeInTheDocument();
    firstRender.unmount();

    render(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Michael Jackson" trackName="Thriller" />
      </QueryClientProvider>,
    );

    expect(screen.getByText("Some lyrics")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
