import type { Column } from "@tanstack/react-table";

interface SelectFilterProps<TData> {
  column: Column<TData>;
  title: string;
  options: string[];
}

export function SelectFilter<TData>({
  column,
  title,
  options,
}: SelectFilterProps<TData>) {
  const columnFilterValue =
    (column.getFilterValue() as string | undefined) ?? "all";

  return (
    <select
      aria-label={title}
      value={columnFilterValue}
      onChange={(e) => {
        const value = e.target.value;
        column.setFilterValue(value === "all" ? undefined : value);
      }}
      className="h-8 rounded-md border border-input bg-transparent px-2 text-sm"
    >
      <option value="all">All</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
