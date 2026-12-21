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
