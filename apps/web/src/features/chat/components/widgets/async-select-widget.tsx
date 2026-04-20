import { useEffect } from "react";
import { LoaderCircle, SearchX } from "lucide-react";
import type { SelectOption } from "../../types";
import { useDebouncedSearch } from "../../hooks/use-debounced-search";
import { scrollIntoView } from "../../utils/scroll-into-view";

interface AsyncSelectWidgetProps {
  /** Server-side search function — called with debounced query text */
  search: (query: string) => Promise<SelectOption[]>;
  /** Debounce delay in ms before calling search (default 300) */
  debounceMs?: number;
  /** Current query text from the user's typing in the contentEditable */
  query: string;
  highlightIndex: number;
  onSelect: (value: string, label: string) => void;
  /**
   * Reports fetched results back to the parent (TokenInput) so that
   * keyboard Enter/Tab selection works — the parent needs access to
   * the current results array to know which item is highlighted.
   */
  onResultsChange?: (results: SelectOption[]) => void;
}

/**
 * Value-select widget for server-side search.
 *
 * Used when a field type has `widgetType: "async-select"`.  Unlike
 * SelectWidget (which filters a static list client-side), this widget
 * calls a `search()` function that hits the server on every query change.
 *
 * Flow:
 * 1. User types in the contentEditable → TokenInput updates dropdown query
 * 2. query prop changes → debounced search fires after `debounceMs`
 * 3. Results arrive → rendered as a list, reported to parent via onResultsChange
 * 4. User clicks or presses Enter → onSelect fires with the chosen value
 *
 * The debounce prevents hammering the server on every keystroke.
 * A `cancelled` flag in the effect cleanup prevents stale results from
 * overwriting newer ones (race condition protection).
 */
export function AsyncSelectWidget({
  search,
  debounceMs = 300,
  query,
  highlightIndex,
  onSelect,
  onResultsChange,
}: AsyncSelectWidgetProps) {
  const { results: options, isLoading } = useDebouncedSearch(
    search,
    query,
    debounceMs,
  );

  // Report results to the parent (TokenInput) so its keyboard handler
  // can navigate them. Runs after commit — calling setState during the
  // child's render would crash with "cannot update a component while
  // rendering a different component".
  useEffect(() => {
    onResultsChange?.(options);
  }, [options, onResultsChange]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center gap-2 py-6">
        <LoaderCircle className="text-muted-foreground size-5 animate-spin" />
        <span className="text-muted-foreground text-xs">
          Searching{query ? ` for "${query}"` : ""}...
        </span>
      </div>
    );
  }

  if (options.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6">
        <SearchX className="text-muted-foreground size-5" />
        <span className="text-muted-foreground text-xs">
          No matches for &ldquo;{query}&rdquo;
        </span>
      </div>
    );
  }

  return (
    <div className="max-h-55 overflow-y-auto p-1">
      {options.map((opt, index) => {
        const isHighlighted = index === highlightIndex;

        return (
          <button
            key={opt.value}
            type="button"
            ref={isHighlighted ? scrollIntoView : undefined}
            data-option-item
            data-highlighted={isHighlighted || undefined}
            onClick={() => {
              onSelect(opt.value, opt.label);
            }}
            className="hover:bg-accent flex w-full rounded-sm px-2 py-1.5 text-left text-sm data-highlighted:bg-accent"
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
