import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Suggestion from "@/components/Suggestion/Suggestion";
import type { Suggestion as SuggestionItem } from "@/types";

const suggestions: SuggestionItem[] = [
  {
    artist: "Michael Jackson",
    title: "Thriller",
    cover: "https://example.com/thriller.jpg",
    artistImage: "https://example.com/michael-jackson.jpg",
    duration: 358,
    preview: null,
  },
  {
    artist: "Michael Jackson",
    title: "Beat It",
    cover: null,
    artistImage: null,
    duration: 259,
    preview: null,
  },
];

describe("Suggestion", () => {
  it("renders a listbox with formatted options", () => {
    render(
      <Suggestion
        suggestions={suggestions}
        highlightedIndex={1}
        onSelect={vi.fn()}
        onHighlight={vi.fn()}
      />,
    );

    expect(screen.getByRole("listbox", { name: /suggestions/i })).toBeInTheDocument();
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveAttribute("aria-selected", "false");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Thriller")).toBeInTheDocument();
    expect(screen.getByText("5:58")).toBeInTheDocument();
    expect(options[0].querySelectorAll("img")).toHaveLength(2);
    expect(options[1].querySelectorAll("img")).toHaveLength(0);
  });

  it("selects an option and reports hovered options", () => {
    const onSelect = vi.fn();
    const onHighlight = vi.fn();

    render(
      <Suggestion
        suggestions={suggestions}
        highlightedIndex={-1}
        onSelect={onSelect}
        onHighlight={onHighlight}
      />,
    );

    const options = screen.getAllByRole("option");
    fireEvent.mouseEnter(options[0]);
    fireEvent.click(options[0]);

    expect(onHighlight).toHaveBeenCalledWith(0);
    expect(onSelect).toHaveBeenCalledWith(suggestions[0]);
  });

  it("omits track length when duration is unavailable", () => {
    const suggestionWithoutDuration: SuggestionItem = {
      ...suggestions[0],
      duration: null,
    };

    render(
      <Suggestion
        suggestions={[suggestionWithoutDuration]}
        highlightedIndex={-1}
        onSelect={vi.fn()}
        onHighlight={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText(/track length/i)).not.toBeInTheDocument();
  });

  it("falls back to placeholders for unsafe image URLs", () => {
    const unsafeSuggestion: SuggestionItem = {
      artist: "Michael Jackson",
      title: "Thriller",
      cover: "javascript:alert(1)",
      artistImage: "data:image/svg+xml,%3Csvg/%3E",
      duration: 358,
      preview: null,
    };

    const { container } = render(
      <Suggestion
        suggestions={[unsafeSuggestion]}
        highlightedIndex={-1}
        onSelect={vi.fn()}
        onHighlight={vi.fn()}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByText("♪")).toBeInTheDocument();
  });

  it("renders nothing without suggestions", () => {
    const { container } = render(
      <Suggestion
        suggestions={[]}
        highlightedIndex={-1}
        onSelect={vi.fn()}
        onHighlight={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
