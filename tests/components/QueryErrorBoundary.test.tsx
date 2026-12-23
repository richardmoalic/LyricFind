/**
 * ==========================================================
 * NAME: QueryErrorBoundary.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies render-error fallback behavior and retry reset of the error boundary.
 * DEPENDENCIES: @testing-library/react, @testing-library/user-event, vitest, @/components/Query/QueryErrorBoundary
 * USE CASES: Regression coverage for QueryErrorBoundary fallback and recovery.
 * ==========================================================
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import QueryErrorBoundary from "@/components/Query/QueryErrorBoundary";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("QueryErrorBoundary", () => {
  it("retries a render error when Try again is clicked", async () => {
    let shouldThrow = true;

    function Throwing() {
      if (shouldThrow) {
        throw new Error("Render failed once");
      }
      return <p>Recovered content</p>;
    }

    const user = userEvent.setup();
    render(
      <QueryErrorBoundary resetKeys={["initial"]}>
        <Throwing />
      </QueryErrorBoundary>,
    );

    expect(screen.getByText("Render failed once")).toBeInTheDocument();

    shouldThrow = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Recovered content")).toBeInTheDocument();
    expect(screen.queryByText("Render failed once")).not.toBeInTheDocument();
  });

  it("resets when reset keys change", () => {
    function ConditionalThrow({ fail }: { fail: boolean }) {
      if (fail) {
        throw new Error("Render failed");
      }
      return <p>Recovered content</p>;
    }

    const { rerender } = render(
      <QueryErrorBoundary resetKeys={["first"]}>
        <ConditionalThrow fail />
      </QueryErrorBoundary>,
    );

    expect(screen.getByText("Render failed")).toBeInTheDocument();

    rerender(
      <QueryErrorBoundary resetKeys={["second"]}>
        <ConditionalThrow fail={false} />
      </QueryErrorBoundary>,
    );

    expect(screen.getByText("Recovered content")).toBeInTheDocument();
  });
});
