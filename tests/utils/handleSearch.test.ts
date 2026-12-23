/**
 * ==========================================================
 * NAME: handleSearch.test.ts
 * TYPE: Utility unit test suite
 * PURPOSE: Verifies trimming and rejection of empty or whitespace-only artist/song fields.
 * DEPENDENCIES: vitest, @/utils/handleSearch
 * USE CASES: Regression coverage for search input validation.
 * ==========================================================
 */
import { describe, expect, it } from "vitest";
import { handleSearch } from "@/utils/handleSearch";

describe("handleSearch", () => {
  it("returns trimmed artist and song", () => {
    expect(handleSearch("  Michael Jackson ", " Thriller  ")).toEqual({
      artist: "Michael Jackson",
      song: "Thriller",
    });
  });

  it("returns null when either field is missing", () => {
    expect(handleSearch("", "Thriller")).toBeNull();
    expect(handleSearch("Michael Jackson", "")).toBeNull();
  });

  it("returns null when either field is whitespace only", () => {
    expect(handleSearch("   ", "Thriller")).toBeNull();
    expect(handleSearch("Michael Jackson", "  ")).toBeNull();
  });
});
