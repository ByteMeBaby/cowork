import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { cn } from "@workspace/ui/lib/utils";
import type { ChatModel } from "./types";

interface ModelSelectorProps {
  models: ChatModel[];
  selectedModelId: string | undefined;
  onModelChange: (modelId: string) => void;
  isLoading?: boolean;
}

export function ModelSelector({
  models,
  selectedModelId,
  onModelChange,
  isLoading,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const selected = models.find((m) => m.id === selectedModelId);
  const disabled = isLoading === true || models.length === 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        role="combobox"
        aria-label="Model"
        aria-expanded={open}
        disabled={disabled}
        className={cn(
          "border-input dark:bg-input/30 dark:hover:bg-input/50 flex h-8 w-fit max-w-[180px] items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-1 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none",
          "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <span
          className={cn(
            "line-clamp-1",
            !selected && "text-muted-foreground",
          )}
        >
          {selected ? selected.name : "No models"}
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="end">
        <Command>
          <CommandInput placeholder="Search..." aria-label="Filter" />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup>
              {models.map((model) => {
                const isSelected = model.id === selectedModelId;
                return (
                  <CommandItem
                    key={model.id}
                    value={model.name}
                    onSelect={() => {
                      onModelChange(model.id);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "size-4",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {model.name}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
