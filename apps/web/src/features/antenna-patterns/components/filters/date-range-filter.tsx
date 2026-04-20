import type { Column } from "@tanstack/react-table";
import { Input } from "@workspace/ui/components/input";

type DateRangeValue = [string | undefined, string | undefined];

interface DateRangeFilterProps<TData> {
  column: Column<TData>;
  title: string;
}

export function DateRangeFilter<TData>({
  column,
  title,
}: DateRangeFilterProps<TData>) {
  const filterValue = (column.getFilterValue() as
    | DateRangeValue
    | undefined) ?? [undefined, undefined];

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-muted-foreground">
        {title}
      </label>
      <div className="flex items-center gap-1">
        <Input
          type="date"
          aria-label="From date"
          value={filterValue[0] ?? ""}
          onChange={(e) => {
            const val = e.target.value;
            column.setFilterValue((old: DateRangeValue | undefined) => {
              const next: DateRangeValue = [
                val || undefined,
                old?.[1],
              ];
              return next[0] === undefined && next[1] === undefined
                ? undefined
                : next;
            });
          }}
          className="h-8 w-36"
        />
        <span className="text-xs text-muted-foreground">to</span>
        <Input
          type="date"
          aria-label="To date"
          value={filterValue[1] ?? ""}
          onChange={(e) => {
            const val = e.target.value;
            column.setFilterValue((old: DateRangeValue | undefined) => {
              const next: DateRangeValue = [
                old?.[0],
                val || undefined,
              ];
              return next[0] === undefined && next[1] === undefined
                ? undefined
                : next;
            });
          }}
          className="h-8 w-36"
        />
      </div>
    </div>
  );
}
