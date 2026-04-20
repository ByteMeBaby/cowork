import { useState } from "react";
import { Button } from "@workspace/ui/components/button";

interface DateWidgetProps {
  onSelect: (value: string, label: string) => void;
}

/**
 * Value-select widget for dates.
 *
 * Renders a native <input type="date"> with a "Set" button.
 * The value is stored as ISO date string (e.g. "2025-03-15") and
 * the label is formatted for display (e.g. "Mar 15, 2025").
 *
 * Enter key in the date input also submits.
 */
export function DateWidget({ onSelect }: DateWidgetProps) {
  const [value, setValue] = useState("");

  function handleSubmit() {
    if (!value) {
      return;
    }
    // Parse as local date (avoid timezone shift by appending T00:00:00)
    const date = new Date(value + "T00:00:00");
    const label = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    onSelect(value, label);
  }

  return (
    <div className="flex items-center gap-2 p-3">
      <input
        type="date"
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
        aria-label="Select date"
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
