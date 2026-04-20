import type { Column } from "@tanstack/react-table";
import { DateRangeFilter } from "./filters/date-range-filter";
import { MultiSelectFilter } from "./filters/multi-select-filter";
import { NumberRangeFilter } from "./filters/number-range-filter";
import { RadioFilter } from "./filters/radio-filter";
import { SelectFilter } from "./filters/select-filter";

export function ColumnFilter<TData>({ column }: { column: Column<TData> }) {
  const meta = column.columnDef.meta;
  if (!meta || !column.getCanFilter()) {
    return null;
  }

  switch (meta.filterType) {
    case "radio":
      return <RadioFilter column={column} options={meta.filterOptions ?? []} />;
    case "select":
      return (
        <SelectFilter
          column={column}
          title={meta.filterTitle ?? ""}
          options={meta.filterOptions ?? []}
        />
      );
    case "number-range":
      return <NumberRangeFilter column={column} />;
    case "date-range":
      return (
        <DateRangeFilter column={column} title={meta.filterTitle ?? ""} />
      );
    case "multi-select":
      return (
        <MultiSelectFilter column={column} title={meta.filterTitle ?? ""} />
      );
    default:
      return null;
  }
}
