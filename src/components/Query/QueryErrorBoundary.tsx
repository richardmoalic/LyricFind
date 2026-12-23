/**
 * ==========================================================
 * NAME: QueryErrorBoundary.tsx
 * TYPE: React error boundary component
 * PURPOSE: Catches lyrics query render errors and resets when search keys change.
 * DEPENDENCIES: react, react-error-boundary, @/components/ErrorFallback/ErrorFallback
 * USE CASES: Recovering from render failures during lyrics loading and retrying via the fallback action.
 * ==========================================================
 */
import type { ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";

/**
 * Props for the QueryErrorBoundary component.
 */
export interface QueryErrorBoundaryProps {
  /** Content protected by the error boundary. */
  children: ReactNode;
  /** Values that reset the boundary when they change. */
  resetKeys: unknown[];
}

/**
 * Catches render errors in the lyrics query subtree and offers retry recovery.
 */
function QueryErrorBoundary({ children, resetKeys }: QueryErrorBoundaryProps) {
  return (
    <ErrorBoundary
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ErrorFallback
          error={error}
          onRetry={() => resetErrorBoundary()}
        />
      )}
      resetKeys={resetKeys}
    >
      {children}
    </ErrorBoundary>
  );
}

export default QueryErrorBoundary;
