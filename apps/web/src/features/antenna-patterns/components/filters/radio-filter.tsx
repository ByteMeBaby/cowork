import type { Column } from "@tanstack/react-table";

interface RadioFilterProps<TData> {
  column: Column<TData>;
  options: string[];
}

export function RadioFilter<TData>({
  column,
  options,
}: RadioFilterProps<TData>) {
  const columnFilterValue = column.getFilterValue() as string | undefined;
  const name = `filter-${column.id}`;

  return (
    <fieldset className="flex items-center gap-2">
      {options.map((option) => {
        const value = option.toLowerCase();
        const isChecked =
          value === "all"
            ? columnFilterValue === undefined || columnFilterValue === "all"
            : columnFilterValue === value;

        return (
          <label key={option} className="flex items-center gap-1 text-sm">
            <input
              type="radio"
              name={name}
              value={value}
              checked={isChecked}
              onChange={() => {
                column.setFilterValue(value === "all" ? undefined : value);
              }}
            />
            {option}
          </label>
        );
      })}
    </fieldset>
  );
}
