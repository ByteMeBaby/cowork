import {
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type ColumnFilter,
  type RowSelectionState,
  type OnChangeFn,
  type Table as TableInstance,
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getFacetedUniqueValues,
  flexRender,
} from "@tanstack/react-table";
import { X } from "lucide-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { type RefObject, useState } from "react";
import { cn } from "@workspace/ui/lib/utils";

export interface DataTableFilterHandle {
  setColumnFilters: React.Dispatch<React.SetStateAction<ColumnFiltersState>>;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  onRowClick?: (row: TData) => void;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  enableRowSelection?: boolean | ((row: { original: TData }) => boolean);
  getRowId?: (row: TData) => string;
  meta?: Record<string, unknown>;
  filterRef?: RefObject<DataTableFilterHandle | null>;
}

interface FilterBadge {
  key: string;
  label: string;
  onRemove: () => void;
}

function getFilterBadges<TData>(
  filters: ColumnFilter[],
  table: TableInstance<TData>,
): FilterBadge[] {
  const badges: FilterBadge[] = [];

  for (const filter of filters) {
    const column = table.getColumn(filter.id);
    if (!column) {
      continue;
    }
    const title = column.columnDef.meta?.filterTitle ?? filter.id;
    const filterType = column.columnDef.meta?.filterType;

    if (filterType === "multi-select" && Array.isArray(filter.value)) {
      for (const value of filter.value as string[]) {
        badges.push({
          key: `${filter.id}:${value}`,
          label: `${title}: ${value}`,
          onRemove: () => {
            const current =
              (column.getFilterValue() as string[] | undefined) ?? [];
            const next = current.filter((v) => v !== value);
            column.setFilterValue(next.length > 0 ? next : undefined);
          },
        });
      }
    } else if (filterType === "date-range" && Array.isArray(filter.value)) {
      const [from, to] = filter.value as [string?, string?];
      const parts = [from ?? "…", to ?? "…"];
      badges.push({
        key: filter.id,
        label: `${title}: ${parts[0]} – ${parts[1]}`,
        onRemove: () => {
          column.setFilterValue(undefined);
        },
      });
    } else if (
      filterType === "number-range" &&
      Array.isArray(filter.value)
    ) {
      const [min, max] = filter.value as [number?, number?];
      const parts = [
        min !== undefined ? String(min) : "…",
        max !== undefined ? String(max) : "…",
      ];
      badges.push({
        key: filter.id,
        label: `${title}: ${parts[0]} – ${parts[1]}`,
        onRemove: () => {
          column.setFilterValue(undefined);
        },
      });
    } else {
      badges.push({
        key: filter.id,
        label: `${title}: ${String(filter.value)}`,
        onRemove: () => {
          column.setFilterValue(undefined);
        },
      });
    }
  }

  return badges;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  onRowClick,
  rowSelection,
  onRowSelectionChange,
  enableRowSelection,
  getRowId,
  meta,
  filterRef,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  if (filterRef) {
    filterRef.current = { setColumnFilters };
  }

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      ...(rowSelection !== undefined ? { rowSelection } : {}),
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange,
    enableRowSelection: enableRowSelection ?? false,
    getRowId,
    meta,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const filterBadges = getFilterBadges(columnFilters, table);

  const totalRows = data.length;
  const visibleRows = table.getRowModel().rows.length;
  const isFiltered = columnFilters.length > 0;
  const emptyMessage = isFiltered
    ? "No patterns match the current filters."
    : "No results.";

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      {filterBadges.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5 border-b border-border bg-surface-2 px-4 py-2.5"
          aria-label="Active filters"
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Filters:
          </span>
          {filterBadges.map((badge) => (
            <Badge
              key={badge.key}
              variant="secondary"
              className="h-5 gap-1 rounded-md border border-border-strong/50 bg-primary-soft pr-0.5 text-xs font-medium text-primary-soft-foreground"
            >
              {badge.label}
              <button
                type="button"
                onClick={badge.onRemove}
                aria-label={`Remove filter ${badge.label}`}
                className="ml-0.5 rounded-sm p-0.5 transition-colors hover:bg-primary/10"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              table.resetColumnFilters();
            }}
            className="ml-1 h-6 px-2 text-xs"
          >
            Clear all
          </Button>
          <span className="ml-auto text-[10px] tabular-nums text-muted-foreground">
            {String(visibleRows)} of {String(totalRows)}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <Table className="text-sm">
          <TableHeader className="bg-surface-2">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-b border-border hover:bg-transparent"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-9 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => {
                const selected = row.getIsSelected();
                return (
                  <TableRow
                    key={row.id}
                    data-state={selected ? "selected" : undefined}
                    className={cn(
                      "group/row relative h-8 border-b border-border/60 last:border-b-0 transition-colors",
                      onRowClick && "cursor-pointer",
                      selected
                        ? "bg-primary-soft/60 hover:bg-primary-soft"
                        : "hover:bg-surface-2",
                    )}
                    onClick={() => onRowClick?.(row.original)}
                  >
                    {row.getVisibleCells().map((cell, cellIndex) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "h-8 px-3 py-1.5 text-foreground tabular-nums",
                          cellIndex === 0 && selected
                            ? "relative before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-primary"
                            : undefined,
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
