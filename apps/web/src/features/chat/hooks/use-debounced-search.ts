import { useEffect, useState } from "react";

interface DebouncedSearchResult<T> {
  results: T[];
  isLoading: boolean;
}

/**
 * Debounces an async search function and manages loading/results state.
 *
 * Fires `search(query)` after `debounceMs` of inactivity. Includes race
 * condition protection — if a newer query fires before the previous one
 * resolves, the stale result is discarded.
 */
export function useDebouncedSearch<T>(
  search: (query: string) => Promise<T[]>,
  query: string,
  debounceMs: number,
): DebouncedSearchResult<T> {
  const [results, setResults] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      setIsLoading(true);
      void search(query).then((data) => {
        if (!cancelled) {
          setResults(data);
          setIsLoading(false);
        }
      });
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, search, debounceMs]);

  return { results, isLoading };
}
