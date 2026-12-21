import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSuggestions } from "@/utils/suggestions";
import { isAbortError } from "@/utils/errors";
import type { Suggestion } from "@/types";

export const SUGGEST_DEBOUNCE_MS = 250;

export interface UseSuggestionsResult {
  suggestions: Suggestion[];
  error: Error | null;
}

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
