import type { SelectOption } from "../../types";
import { scrollIntoView } from "../../utils/scroll-into-view";

interface SelectWidgetProps {
  options: SelectOption[];
  query: string;
  highlightIndex: number;
  onSelect: (value: string, label: string) => void;
}

/**
 * Value-select widget for static option lists.
 *
 * Used when a field type has `widgetType: "select"` — all options are
 * provided upfront and filtered client-side by the query string.
 *
 * The parent TokenInput drives keyboard navigation (highlightIndex)
 * and this component renders the filtered list with the correct item
 * highlighted.  Clicking an item calls `onSelect(value, label)`.
 */
export function SelectWidget({
  options,
  query,
  highlightIndex,
  onSelect,
}: SelectWidgetProps) {
  // Client-side filter: match query against both label and value
  const filtered = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(query.toLowerCase()) ||
      opt.value.toLowerCase().includes(query.toLowerCase()),
  );

  if (filtered.length === 0) {
    return (
      <div className="text-muted-foreground py-4 text-center text-sm">
        No matches for &ldquo;{query}&rdquo;
      </div>
    );
  }

  return (
    <div className="max-h-55 overflow-y-auto p-1">
      {filtered.map((opt, index) => {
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
