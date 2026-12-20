import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSuggestions } from "@/utils/suggestions";
import type { Suggestion } from "@/types";

export const SUGGEST_DEBOUNCE_MS = 250;

export function useSuggestions(term: string): Suggestion[] {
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

  const query = useQuery({
    queryKey: ["suggestions", debouncedTerm],
    queryFn: () => fetchSuggestions(debouncedTerm),
    enabled: debouncedTerm.length > 0,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  return query.data ?? [];
}
