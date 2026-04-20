import { useRef, useState } from "react";
import type {
  CellContext,
  ColumnDef,
  RowSelectionState,
} from "@tanstack/react-table";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Button } from "@workspace/ui/components/button";
import type { RefObject } from "react";
import type { AntennaPattern } from "../types";
import { getColumns } from "../columns";
import { DataTable, type DataTableFilterHandle } from "./data-table";
import { PatternDialog } from "./pattern-dialog";
import { ComparisonDialog } from "./comparison-dialog";
import { CombineDialog } from "./combine-dialog";

interface AntennaPatternTableProps {
  data: AntennaPattern[];
  onAdd?: (pattern: AntennaPattern) => void;
  filterRef?: RefObject<DataTableFilterHandle | null>;
}

const dataColumns = getColumns();

const MAX_SELECTION = 4;
const COMBINE_REQUIRES = 2;

function SelectCell({ row, table }: CellContext<AntennaPattern, unknown>) {
  const meta = table.options.meta as
    | { selectedCountRef: React.RefObject<number> }
    | undefined;
  const isSelected = row.getIsSelected();
  const isDisabled =
    !isSelected && (meta?.selectedCountRef.current ?? 0) >= MAX_SELECTION;
  return (
    <Checkbox
      checked={isSelected}
      disabled={isDisabled}
      aria-label={`Select ${row.original.patternName} for comparison`}
      onCheckedChange={(checked) => {
        row.toggleSelected(!!checked);
      }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
      }}
    />
  );
}

const selectColumn: ColumnDef<AntennaPattern> = {
  id: "select",
  header: () => null,
  cell: SelectCell,
  enableSorting: false,
  enableColumnFilter: false,
  meta: { filterType: "none" as const },
};

const columns: ColumnDef<AntennaPattern>[] = [selectColumn, ...dataColumns];

export function AntennaPatternTable({ data, onAdd, filterRef }: AntennaPatternTableProps) {
  const [selectedPattern, setSelectedPattern] = useState<AntennaPattern | null>(
    null,
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [combineOpen, setCombineOpen] = useState(false);

  const selectedCount = Object.keys(rowSelection).length;
  const selectedCountRef = useRef(selectedCount);
  selectedCountRef.current = selectedCount;

  const tableMeta = { selectedCountRef };

  const selectedPatterns = data.filter((p) =>
    Object.keys(rowSelection).includes(p.id),
  );

  function handleRowClick(pattern: AntennaPattern) {
    setSelectedPattern(pattern);
  }

  function handleDialogOpenChange(open: boolean) {
    if (!open) {
      setSelectedPattern(null);
    }
  }

  function handleRowSelectionChange(
    updaterOrValue:
      | RowSelectionState
      | ((prev: RowSelectionState) => RowSelectionState),
  ) {
    setRowSelection((prev) => {
      const next =
        typeof updaterOrValue === "function"
          ? updaterOrValue(prev)
          : updaterOrValue;
      if (Object.keys(next).length > MAX_SELECTION) {
        return prev;
      }
      return next;
    });
  }

  const canCompare = selectedPatterns.length >= 2;
  const canCombine = selectedPatterns.length === COMBINE_REQUIRES;
  const combinePair: [AntennaPattern, AntennaPattern] | null = canCombine
    ? [selectedPatterns[0]!, selectedPatterns[1]!] // eslint-disable-line @typescript-eslint/no-non-null-assertion -- length already checked
    : null;

  function handleCombineConfirm(combined: AntennaPattern) {
    onAdd?.(combined);
    setRowSelection({});
    setCombineOpen(false);
  }

  return (
    <>
      {canCompare && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-sm">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-flex h-5 items-center rounded-full bg-primary px-2 text-[10px] font-semibold tabular-nums text-primary-foreground">
              {String(selectedPatterns.length)}
            </span>
            selected
          </span>
          <span className="flex flex-wrap gap-x-1 text-xs font-medium text-foreground">
            {selectedPatterns.map((p, i) => (
              <span key={p.id}>
                {i > 0 && (
                  <span className="mx-1 text-muted-foreground">·</span>
                )}
                {p.patternName}
              </span>
            ))}
          </span>
          <div className="ml-auto flex items-center gap-1">
            <Button
              size="sm"
              onClick={() => {
                setComparisonOpen(true);
              }}
            >
              Compare
            </Button>
            {canCombine && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCombineOpen(true);
                }}
              >
                Combine
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setRowSelection({});
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      )}
      <DataTable
        columns={columns}
        data={data}
        onRowClick={handleRowClick}
        rowSelection={rowSelection}
        onRowSelectionChange={handleRowSelectionChange}
        enableRowSelection
        getRowId={(pattern) => pattern.id}
        meta={tableMeta}
        filterRef={filterRef}
      />
      <PatternDialog
        pattern={selectedPattern}
        open={selectedPattern !== null}
        onOpenChange={handleDialogOpenChange}
      />
      {canCompare && (
        <ComparisonDialog
          patterns={selectedPatterns}
          open={comparisonOpen}
          onOpenChange={setComparisonOpen}
        />
      )}
      {combinePair && (
        <CombineDialog
          patterns={combinePair}
          open={combineOpen}
          onOpenChange={setCombineOpen}
          onConfirm={handleCombineConfirm}
        />
      )}
    </>
  );
}
