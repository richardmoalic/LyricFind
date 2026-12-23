/**
 * ==========================================================
 * NAME: formatDuration.test.ts
 * TYPE: Utility unit test suite
 * PURPOSE: Verifies duration formatting, flooring, and invalid-value handling.
 * DEPENDENCIES: vitest, @/utils/formatDuration
 * USE CASES: Regression coverage for track duration display text.
 * ==========================================================
 */
import { describe, expect, it } from "vitest";
import { formatDuration } from "@/utils/formatDuration";

describe("formatDuration", () => {
  it("formats whole seconds as minutes and zero-padded seconds", () => {
    expect(formatDuration(358)).toBe("5:58");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(0)).toBe("0:00");
  });

  it("floors fractional seconds", () => {
    expect(formatDuration(59.9)).toBe("0:59");
  });

  it("returns an empty string for missing or invalid values", () => {
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(Number.NaN)).toBe("");
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("");
    expect(formatDuration(-1)).toBe("");
  });
});
