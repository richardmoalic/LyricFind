/**
 * ==========================================================
 * NAME: LoadingAnimation.test.tsx
 * TYPE: React component test suite
 * PURPOSE: Verifies the polite loading status and accessible loading text.
 * DEPENDENCIES: @testing-library/react, vitest, @/components/LoadingAnimation/LoadingAnimation
 * USE CASES: Regression coverage for the loading indicator.
 * ==========================================================
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LoadingAnimation from "@/components/LoadingAnimation/LoadingAnimation";

describe("LoadingAnimation", () => {
  it("renders a polite loading status", () => {
    render(<LoadingAnimation />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading...");
    expect(status).toHaveAttribute("aria-live", "polite");
  });
});
