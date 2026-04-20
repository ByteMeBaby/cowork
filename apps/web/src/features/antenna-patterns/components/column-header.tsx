import type { Column } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ListFilter } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { ColumnFilter } from "./column-filter";

interface ColumnHeaderProps<TData> {
  column: Column<TData>;
  title: string;
}

export function ColumnHeader<TData>({
  column,
  title,
}: ColumnHeaderProps<TData>) {
  const sorted = column.getIsSorted();
  const meta = column.columnDef.meta;
  const hasFilter =
    meta?.filterType && meta.filterType !== "none" && column.getCanFilter();
  const isFilterActive = column.getFilterValue() !== undefined;

  return (
    <div className="group/header flex items-center justify-between gap-1">
      <button
        type="button"
        className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => {
          column.toggleSorting(sorted === "asc");
        }}
      >
        {title}
        {sorted === "asc" ? (
          <ArrowUp className="size-3 shrink-0 text-foreground" strokeWidth={2.25} />
        ) : sorted === "desc" ? (
          <ArrowDown className="size-3 shrink-0 text-foreground" strokeWidth={2.25} />
        ) : (
          <ArrowUpDown className="size-3 shrink-0 text-muted-foreground/40 transition-opacity group-hover/header:text-muted-foreground/70" />
        )}
      </button>
      {hasFilter ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`inline-flex size-5 items-center justify-center rounded transition-colors ${
                isFilterActive
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground/40 hover:bg-accent hover:text-foreground"
              }`}
              aria-label={`Filter ${title}`}
            >
              <ListFilter className="size-3" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-3">
            <ColumnFilter column={column} />
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
