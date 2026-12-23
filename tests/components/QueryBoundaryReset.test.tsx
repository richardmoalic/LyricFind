/**
 * ==========================================================
 * NAME: QueryBoundaryReset.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies the query error boundary resets when search inputs change and recovers after render failures.
 * DEPENDENCIES: @testing-library/react, @tanstack/react-query, vitest, @/components/Query/Query, ../testUtils
 * USE CASES: Regression coverage for error-boundary reset keys on new searches.
 * ==========================================================
 */
import { render, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Query from "@/components/Query/Query";
import { createTestQueryClient } from "../testUtils";

const loadingState = vi.hoisted(() => ({ shouldThrow: true }));

vi.mock("@/components/LoadingAnimation/LoadingAnimation", () => ({
  default: function MockLoadingAnimation() {
    if (loadingState.shouldThrow) {
      throw new Error("Loading render failed");
    }
    return null;
  },
}));

beforeEach(() => {
  loadingState.shouldThrow = true;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("Query error boundary reset keys", () => {
  it("resets a caught render error when search props change", () => {
    const fetchMock = vi.fn(
      () => new Promise<Response>(() => undefined),
    );
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = createTestQueryClient();

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Artist A" trackName="Song" />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Loading render failed",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    loadingState.shouldThrow = false;
    rerender(
      <QueryClientProvider client={queryClient}>
        <Query artistName="Artist B" trackName="Song" />
      </QueryClientProvider>,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://api.lyrics.ovh/v1/Artist%20B/Song",
    );
  });
});
