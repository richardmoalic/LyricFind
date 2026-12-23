/**
 * ==========================================================
 * NAME: useSuggestions.ts
 * TYPE: React hook module
 * PURPOSE: Debounces suggestion terms and exposes TanStack Query suggestions with cancellation-safe error filtering.
 * DEPENDENCIES: react, @tanstack/react-query, @/utils/suggestions, @/utils/errors, @/types
 * USE CASES: Powering SearchBar suggestion discovery and hiding stale or aborted suggestion errors.
 * ==========================================================
 */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSuggestions } from "@/utils/suggestions";
import { isAbortError } from "@/utils/errors";
import type { Suggestion } from "@/types";

/** Delay in milliseconds before a typed term triggers a suggestion request. */
export const SUGGEST_DEBOUNCE_MS = 250;

/**
 * Suggestions and lookup error state returned by the hook.
 */
export interface UseSuggestionsResult {
  /** Suggestions for the current debounced term. */
  suggestions: Suggestion[];
  /** Current non-aborted error for the active term, or `null`. */
  error: Error | null;
}

/**
 * Debounces a search term and fetches suggestion metadata for it.
 *
 * @param term - Raw input from the active search field.
 * @returns Suggestions and any active error for the debounced term.
 */
export function useSuggestions(term: string): UseSuggestionsResult {
  const trimmedTerm = term.trim();
  const [debouncedTerm, setDebouncedTerm] = useState("");

  useEffect(() => {
    if (!trimmedTerm) {
      setDebouncedTerm("");
      return;
    }

    const timeoutId = globalThis.setTimeout(() => {
      setDebouncedTerm(trimmedTerm);
    }, SUGGEST_DEBOUNCE_MS);

    return () => globalThis.clearTimeout(timeoutId);
  }, [trimmedTerm]);

  const query = useQuery<Suggestion[], Error>({
    queryKey: ["suggestions", debouncedTerm],
    queryFn: ({ signal }) => fetchSuggestions(debouncedTerm, signal),
    enabled: debouncedTerm.length > 0,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const error =
    query.isError &&
    !isAbortError(query.error) &&
    trimmedTerm === debouncedTerm
      ? query.error
      : null;

  return {
    suggestions: query.data ?? [],
    error,
  };
}
