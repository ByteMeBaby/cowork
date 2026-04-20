import { useState } from "react";
import { Button } from "@workspace/ui/components/button";
import type { NumberWidgetConfig } from "../../types";

interface NumberWidgetProps {
  config: NumberWidgetConfig;
  onSelect: (value: string, label: string) => void;
}

/**
 * Value-select widget for numeric input.
 *
 * Renders a native <input type="number"> with optional min/max/step
 * constraints from the NumberWidgetConfig.  Both value and label are
 * the same string (the number as typed).
 *
 * Enter key in the number input also submits.
 */
export function NumberWidget({ config, onSelect }: NumberWidgetProps) {
  const [value, setValue] = useState("");

  function handleSubmit() {
    if (!value) {
      return;
    }
    onSelect(value, value);
  }

  return (
    <div className="flex items-center gap-2 p-3">
      <input
        type="number"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleSubmit();
          }
        }}
        min={config.min}
        max={config.max}
        step={config.step}
        placeholder={config.placeholder ?? "Enter a number..."}
        aria-label="Enter number"
        className="border-input bg-background flex-1 rounded-md border px-2 py-1.5 text-sm outline-none"
      />
      <Button
        size="sm"
        disabled={!value}
        onClick={handleSubmit}
      >
        Set
      </Button>
    </div>
  );
}
