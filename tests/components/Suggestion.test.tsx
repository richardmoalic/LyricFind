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
