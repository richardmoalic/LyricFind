/**
 * ==========================================================
 * NAME: main.tsx
 * TYPE: React entry point
 * PURPOSE: Mounts the React application with TanStack Query and development devtools into the root DOM element.
 * DEPENDENCIES: react, react-dom/client, @tanstack/react-query, @tanstack/react-query-devtools, @/App, @/index.css
 * USE CASES: Browser startup in development and production bundles.
 * ==========================================================
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import App from "@/App";
import "@/index.css";

const queryClient = new QueryClient();
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      {import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  </StrictMode>,
);
