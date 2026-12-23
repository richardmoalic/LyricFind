/**
 * ==========================================================
 * NAME: vite.config.ts
 * TYPE: Vite and Vitest configuration module
 * PURPOSE: Configures the React plugin, `@` source alias, jsdom tests, and strict coverage thresholds.
 * DEPENDENCIES: node:url, @vitejs/plugin-react, vitest/config
 * USE CASES: Development server, builds, and Vitest coverage runs.
 * ==========================================================
 */
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./tests/setupTests.ts",
    include: ["tests/**/*.test.{ts,tsx}"],
    css: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.{ts,tsx}"],
      thresholds: {
        statements: 95,
        branches: 94,
        functions: 98,
        lines: 95,
        "src/utils/**": {
          statements: 100,
          branches: 95,
          functions: 100,
          lines: 100,
        },
        "src/components/Query/**": {
          statements: 100,
          branches: 95,
          functions: 100,
          lines: 100,
        },
        "src/components/SearchBar/**": {
          statements: 100,
          branches: 95,
          functions: 100,
          lines: 100,
        },
      },
    },
  },
});
