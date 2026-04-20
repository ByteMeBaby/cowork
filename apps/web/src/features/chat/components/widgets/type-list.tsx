import type { TokenFieldType } from "../../types";
import { scrollIntoView } from "../../utils/scroll-into-view";

interface TypeListProps {
  fieldTypes: TokenFieldType[];
  query: string;
  highlightIndex: number;
  onSelect: (fieldType: TokenFieldType) => void;
}

/**
 * Phase 1 dropdown content: list of available field types.
 *
 * Shown when the user types `@` — displays all registered TokenFieldTypes
 * (e.g. "Antenna Pattern", "Date") filtered by the query text after `@`.
 *
 * Keyboard navigation (Arrow keys, Enter/Tab) is handled by the parent
 * TokenInput — this component just renders the list and highlights the
 * item at `highlightIndex`.  Clicking an item calls `onSelect` which
 * transitions the dropdown to the value-select phase.
 */
export function TypeList({
  fieldTypes,
  query,
  highlightIndex,
  onSelect,
}: TypeListProps) {
  // Filter field types by the query typed after `@`
  // e.g. "@ant" filters to types whose label or id contains "ant"
  const filtered = fieldTypes.filter(
    (ft) =>
      ft.label.toLowerCase().includes(query.toLowerCase()) ||
      ft.id.toLowerCase().includes(query.toLowerCase()),
  );

  if (filtered.length === 0) {
    return (
      <div className="text-muted-foreground py-4 text-center text-sm">
        No matching types
      </div>
    );
  }

  return (
    <div className="max-h-70 overflow-y-auto p-1">
      <div className="text-muted-foreground px-2 py-1.5 text-xs font-medium">
        Select field type
      </div>
      {filtered.map((fieldType, index) => {
        const Icon = fieldType.icon;
        const isHighlighted = index === highlightIndex;

        return (
          <button
            key={fieldType.id}
            type="button"
            ref={isHighlighted ? scrollIntoView : undefined}
            data-type-item
            data-highlighted={isHighlighted || undefined}
            onClick={() => {
              onSelect(fieldType);
            }}
            className="hover:bg-accent flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-sm data-highlighted:bg-accent"
          >
            {/* Colored icon badge */}
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-md border"
              style={{
                backgroundColor: fieldType.color.bg,
                borderColor: fieldType.color.border ?? "transparent",
                color: fieldType.color.text,
              }}
            >
              <Icon className="size-3.5" />
            </span>
            <div>
              <div className="font-medium">{fieldType.label}</div>
              {fieldType.description && (
                <div className="text-muted-foreground text-xs">
                  {fieldType.description}
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
