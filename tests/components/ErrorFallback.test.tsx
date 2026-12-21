import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";

describe("ErrorFallback", () => {
  it("renders the error heading and message", () => {
    render(<ErrorFallback error={new Error("Test error message")} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Oops something went wrong!")).toBeInTheDocument();
    expect(screen.getByText("Test error message")).toBeInTheDocument();
  });

  it("falls back to a generic message for unknown errors", () => {
    render(<ErrorFallback error={{ unexpected: true }} />);

    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });
});
