import type { Column } from "@tanstack/react-table";
import { Input } from "@workspace/ui/components/input";

type RangeValue = [number | undefined, number | undefined];

interface NumberRangeFilterProps<TData> {
  column: Column<TData>;
}

export function NumberRangeFilter<TData>({
  column,
}: NumberRangeFilterProps<TData>) {
  const filterValue = (column.getFilterValue() as RangeValue | undefined) ?? [
    undefined,
    undefined,
  ];

  return (
    <div className="flex items-center gap-1">
      <Input
        type="number"
        placeholder="Min"
        value={filterValue[0] ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          column.setFilterValue((old: RangeValue | undefined) => [
            val ? Number(val) : undefined,
            old?.[1],
          ]);
        }}
        className="h-8 w-20"
      />
      <Input
        type="number"
        placeholder="Max"
        value={filterValue[1] ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          column.setFilterValue((old: RangeValue | undefined) => [
            old?.[0],
            val ? Number(val) : undefined,
          ]);
        }}
        className="h-8 w-20"
      />
    </div>
  );
}
