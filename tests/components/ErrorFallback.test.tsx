/**
 * ==========================================================
 * NAME: ErrorFallback.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies error message rendering, generic fallback text, and optional retry action.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, vitest, @/components/ErrorFallback/ErrorFallback
 * USE CASES: Regression coverage for ErrorFallback rendering and retry behavior.
 * ==========================================================
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";

describe("ErrorFallback", () => {
  it("renders the error heading and message", () => {
    render(<ErrorFallback error={new Error("Test error message")} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Oops something went wrong!")).toBeInTheDocument();
    expect(screen.getByText("Test error message")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("falls back to a generic message for unknown errors", () => {
    render(<ErrorFallback error={{ unexpected: true }} />);

    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("invokes the retry callback when Try again is clicked", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <ErrorFallback error={new Error("Temporary failure")} onRetry={onRetry} />,
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
