import type { DropdownPhase, SelectOption, TokenFieldType } from "../types";
import { TypeList } from "./widgets/type-list";
import { SelectWidget } from "./widgets/select-widget";
import { AsyncSelectWidget } from "./widgets/async-select-widget";
import { DateWidget } from "./widgets/date-widget";
import { NumberWidget } from "./widgets/number-widget";

interface TokenDropdownProps {
  phase: DropdownPhase;
  fieldTypes: TokenFieldType[];
  highlightIndex: number;
  onTypeSelect: (fieldType: TokenFieldType) => void;
  onValueSelect: (value: string, label: string) => void;
  onClose: () => void;
  onAsyncResultsChange?: (results: SelectOption[]) => void;
}

/**
 * Two-phase dropdown that appears above the TokenInput editor.
 *
 * This is the "router" component — it decides which widget to render
 * based on the current `DropdownPhase` state:
 *
 *  1. **closed** → renders nothing
 *  2. **type-select** → shows `TypeList` (field type picker, e.g. "Antenna Pattern", "Date")
 *  3. **value-select** → shows `ValueWidget` (delegates to the correct widget for the selected field type)
 *
 * The dropdown is absolutely positioned above the input (`bottom-full`)
 * so it floats upward from the prompt bar like a context menu.
 */
export function TokenDropdown({
  phase,
  fieldTypes,
  highlightIndex,
  onTypeSelect,
  onValueSelect,
  onClose,
  onAsyncResultsChange,
}: TokenDropdownProps) {
  // Phase 1: nothing visible
  if (phase.phase === "closed") {
    return null;
  }

  return (
    <div
      data-testid="token-dropdown"
      className="bg-popover text-popover-foreground absolute bottom-full left-0 right-0 z-50 mb-2 rounded-md border shadow-md"
    >
      {/* Phase 2: user typed @ — show list of field types to choose from */}
      {phase.phase === "type-select" && (
        <TypeList
          fieldTypes={fieldTypes}
          query={phase.query}
          highlightIndex={highlightIndex}
          onSelect={onTypeSelect}
        />
      )}
      {/* Phase 3: field type selected — show the value-selection widget */}
      {phase.phase === "value-select" && (
        <ValueWidget
          fieldType={phase.fieldType}
          query={phase.query}
          highlightIndex={highlightIndex}
          onSelect={onValueSelect}
          onClose={onClose}
          onAsyncResultsChange={onAsyncResultsChange}
        />
      )}
    </div>
  );
}

/**
 * Renders the value-selection UI for the chosen field type.
 *
 * Structure:
 *  - **Header**: colored icon badge + "@fieldType" label + close button
 *  - **Widget body**: delegates to one of 5 widget types based on the
 *    field type's `widget.widgetType`:
 *      - `select`       → static option list, filtered client-side
 *      - `async-select` → debounced server search
 *      - `date`         → native date input
 *      - `number`       → native number input with min/max/step
 *      - `custom`       → render prop (consumer provides the UI)
 */
function ValueWidget({
  fieldType,
  query,
  highlightIndex,
  onSelect,
  onClose,
  onAsyncResultsChange,
}: {
  fieldType: TokenFieldType;
  query: string;
  highlightIndex: number;
  onSelect: (value: string, label: string) => void;
  onClose: () => void;
  onAsyncResultsChange?: (results: SelectOption[]) => void;
}) {
  const Icon = fieldType.icon;

  return (
    <div>
      {/* Header bar — shows which field type was selected */}
      <div className="flex items-center gap-2 border-b px-3 py-2">
        {/* Colored icon badge matching the field type's theme */}
        <span
          className="flex size-5 items-center justify-center rounded"
          style={{
            backgroundColor: fieldType.color.bg,
            color: fieldType.color.text,
          }}
        >
          <Icon className="size-3" />
        </span>
        {/* Field type name in its theme color */}
        <span
          className="text-xs font-semibold"
          style={{ color: fieldType.color.text }}
        >
          @{fieldType.label.toLowerCase()}
        </span>
        {/* Close button — dismisses the dropdown without selecting a value */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dropdown"
          className="text-muted-foreground hover:text-foreground ml-auto text-sm transition-colors"
        >
          &times;
        </button>
      </div>
      {/* Widget body — render the appropriate input widget */}
      {fieldType.widget.widgetType === "select" && (
        <SelectWidget
          options={fieldType.widget.options}
          query={query}
          highlightIndex={highlightIndex}
          onSelect={onSelect}
        />
      )}
      {fieldType.widget.widgetType === "async-select" && (
        <AsyncSelectWidget
          search={fieldType.widget.search}
          debounceMs={fieldType.widget.debounceMs}
          query={query}
          highlightIndex={highlightIndex}
          onSelect={onSelect}
          onResultsChange={onAsyncResultsChange}
        />
      )}
      {fieldType.widget.widgetType === "date" && (
        <DateWidget onSelect={onSelect} />
      )}
      {fieldType.widget.widgetType === "number" && (
        <NumberWidget config={fieldType.widget} onSelect={onSelect} />
      )}
      {fieldType.widget.widgetType === "custom" &&
        fieldType.widget.render({
          onSelect,
          onCancel: onClose,
        })}
    </div>
  );
}
