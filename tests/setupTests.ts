/**
 * ==========================================================
 * NAME: setupTests.ts
 * TYPE: Vitest setup module
 * PURPOSE: Registers jest-dom matchers, cleans up rendered components, and restores mocks after each test.
 * DEPENDENCIES: @testing-library/jest-dom/vitest, @testing-library/react, vitest
 * USE CASES: Shared setup for every Vitest test file.
 * ==========================================================
 */
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
