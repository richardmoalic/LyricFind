/**
 * ==========================================================
 * NAME: imageUrl.test.ts
 * TYPE: Utility unit test suite
 * PURPOSE: Verifies acceptance of HTTP(S) URLs and rejection of unsafe, malformed, or non-string image values.
 * DEPENDENCIES: vitest, @/utils/imageUrl
 * USE CASES: Regression coverage for image URL scheme validation.
 * ==========================================================
 */
import { describe, expect, it } from "vitest";
import { sanitizeImageUrl } from "@/utils/imageUrl";

describe("sanitizeImageUrl", () => {
  it("accepts trimmed http and https URLs", () => {
    expect(sanitizeImageUrl("https://example.com/cover.jpg")).toBe(
      "https://example.com/cover.jpg",
    );
    expect(sanitizeImageUrl("  http://example.com/artist.png  ")).toBe(
      "http://example.com/artist.png",
    );
  });

  it.each([
    "javascript:alert(1)",
    "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E",
    "blob:https://example.com/asset-id",
    "file:///etc/passwd",
    "//example.com/cover.jpg",
    "/relative/cover.jpg",
    "not a url",
    "",
    "   ",
  ])("rejects unsafe or invalid URL %j", (value) => {
    expect(sanitizeImageUrl(value)).toBeNull();
  });

  it.each([null, undefined, 42, { href: "https://example.com" }])(
    "rejects non-string value",
    (value) => {
      expect(sanitizeImageUrl(value)).toBeNull();
    },
  );
});
