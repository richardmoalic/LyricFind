/**
 * ==========================================================
 * NAME: testUtils.tsx
 * TYPE: Test helper module
 * PURPOSE: Provides a retry-disabled QueryClient factory and a render helper wrapped in QueryClientProvider.
 * DEPENDENCIES: react, @tanstack/react-query, @testing-library/react
 * USE CASES: Isolating query state across component and hook tests.
 * ==========================================================
 */
import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";

/**
 * Creates a QueryClient with retries disabled and an infinite garbage-collection window for tests.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });
}

/**
 * Renders a React element inside a fresh QueryClientProvider.
 *
 * @param ui - Element to render.
 * @returns The Testing Library render result.
 */
export function renderWithQueryClient(ui: ReactElement) {
  const queryClient = createTestQueryClient();
  const result = render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );

  return { ...result, queryClient };
}
