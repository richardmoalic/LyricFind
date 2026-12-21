import type { ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import ErrorFallback from "@/components/ErrorFallback/ErrorFallback";

interface QueryErrorBoundaryProps {
  children: ReactNode;
  resetKeys: unknown[];
}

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
