import { useDeferredValue, useMemo, useState } from "react";
import type { Column } from "@tanstack/react-table";
import { Check, X } from "lucide-react";
import { Badge } from "@workspace/ui/components/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command";
import { cn } from "@workspace/ui/lib/utils";

interface MultiSelectFilterProps<TData> {
  column: Column<TData>;
  title: string;
}

export function MultiSelectFilter<TData>({
  column,
  title,
}: MultiSelectFilterProps<TData>) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const selected = (column.getFilterValue() as string[] | undefined) ?? [];

  const uniqueValues = useMemo(() => {
    const values = new Set<string>();
    for (const value of column.getFacetedUniqueValues().keys()) {
      values.add(String(value));
    }
    return Array.from(values).sort();
  }, [column]);

  const filteredValues = useMemo(() => {
    if (!deferredSearch.trim()) {
      return [];
    }
    const query = deferredSearch.toLowerCase();
    return uniqueValues.filter((v) => v.toLowerCase().includes(query));
  }, [deferredSearch, uniqueValues]);

  function handleToggle(value: string) {
    const isSelected = selected.includes(value);
    const next = isSelected
      ? selected.filter((v) => v !== value)
      : [...selected, value];
    column.setFilterValue(next.length > 0 ? next : undefined);
    setSearch("");
  }

  function handleRemove(value: string) {
    const next = selected.filter((v) => v !== value);
    column.setFilterValue(next.length > 0 ? next : undefined);
  }

  const hasSearch = deferredSearch.trim().length > 0;

  return (
    <div className="flex w-56 flex-col gap-1.5">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selected.map((value) => (
            <Badge
              key={value}
              variant="secondary"
              className="gap-0.5 pr-1 text-xs"
            >
              {value}
              <button
                type="button"
                onClick={() => {
                  handleRemove(value);
                }}
                aria-label={`Remove ${value}`}
                className="ml-0.5 rounded-sm hover:bg-muted"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Command className="rounded-md border border-border" shouldFilter={false}>
        <CommandInput
          placeholder={`Search ${title.toLowerCase()}...`}
          aria-label={`Search ${title}`}
          value={search}
          onValueChange={setSearch}
        />
        <CommandList className="max-h-40">
          {!hasSearch && (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              Type to search...
            </div>
          )}
          {hasSearch && filteredValues.length === 0 && (
            <CommandEmpty>No results.</CommandEmpty>
          )}
          {hasSearch && filteredValues.length > 0 && (
            <CommandGroup>
              {filteredValues.map((value) => {
                const isSelected = selected.includes(value);
                return (
                  <CommandItem
                    key={value}
                    value={value}
                    onSelect={() => {
                      handleToggle(value);
                    }}
                  >
                    <Check
                      className={cn(
                        "size-4",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {value}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </div>
  );
}
