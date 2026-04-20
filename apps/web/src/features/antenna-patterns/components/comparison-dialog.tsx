import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import type { AntennaPattern } from "../types";
import { DiagramTypeChip } from "./diagram-type-chip";
import { PatternComparisonTable } from "./pattern-comparison-table";
import { PolarChart, type PolarSeries } from "./polar-chart";

interface ComparisonDialogProps {
  patterns: AntennaPattern[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

function colorForIndex(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length] ?? "var(--chart-1)";
}

export function ComparisonDialog({
  patterns,
  open,
  onOpenChange,
}: ComparisonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <ComparisonDialogBody
          key={patterns.map((p) => p.id).join(":")}
          patterns={patterns}
        />
      )}
    </Dialog>
  );
}

function ComparisonDialogBody({ patterns }: { patterns: AntennaPattern[] }) {
  const [visibility, setVisibility] = useState<boolean[]>(() =>
    patterns.map(() => true),
  );

  function toggleVisibility(index: number) {
    setVisibility((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  }

  const visiblePatterns = patterns.filter((_, i) => visibility[i] === true);
  const hasAnyVisible = visiblePatterns.length > 0;

  const horizontalSeries: PolarSeries[] = patterns.flatMap((p, i) => {
    if (visibility[i] !== true) {
      return [];
    }
    if (!p.horizontalPattern || p.horizontalPattern.length === 0) {
      return [];
    }
    return [
      {
        name: p.patternName,
        color: colorForIndex(i),
        points: p.horizontalPattern,
      },
    ];
  });

  const verticalSeries: PolarSeries[] = patterns.flatMap((p, i) => {
    if (visibility[i] !== true) {
      return [];
    }
    if (!p.verticalPattern || p.verticalPattern.length === 0) {
      return [];
    }
    return [
      {
        name: p.patternName,
        color: colorForIndex(i),
        points: p.verticalPattern,
      },
    ];
  });

  const hasHorizontalAnywhere = patterns.some(
    (p) => (p.horizontalPattern?.length ?? 0) > 0,
  );
  const hasVerticalAnywhere = patterns.some(
    (p) => (p.verticalPattern?.length ?? 0) > 0,
  );

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
      <DialogHeader>
        <DialogTitle>
          Pattern Comparison ({String(patterns.length)})
        </DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {patterns.map((p, i) => (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1.5 font-medium text-foreground ${
                  visibility[i] === true ? "" : "opacity-40"
                }`}
              >
                <DiagramTypeChip type={p.diagramType} />
                {p.patternName}
              </span>
            ))}
          </div>
        </DialogDescription>
      </DialogHeader>

      <div
        role="group"
        aria-label="Toggle pattern visibility"
        className="flex flex-wrap items-center gap-2"
      >
        {patterns.map((p, i) => {
          const visible = visibility[i] === true;
          const color = colorForIndex(i);
          return (
            <button
              key={p.id}
              type="button"
              role="switch"
              aria-checked={visible}
              aria-label={
                visible ? `Hide ${p.patternName}` : `Show ${p.patternName}`
              }
              onClick={() => {
                toggleVisibility(i);
              }}
              className={`group inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-all ${
                visible
                  ? "border-border-strong bg-card text-foreground shadow-sm"
                  : "border-dashed border-border bg-transparent text-muted-foreground"
              }`}
            >
              <span
                aria-hidden
                className={`inline-block h-2 w-2 rounded-full transition-opacity ${
                  visible ? "opacity-100" : "opacity-30"
                }`}
                style={{ backgroundColor: color }}
              />
              <span>{p.patternName}</span>
              {visible ? (
                <Eye
                  aria-hidden
                  className="size-3 text-muted-foreground"
                  strokeWidth={2}
                />
              ) : (
                <EyeOff
                  aria-hidden
                  className="size-3 text-muted-foreground"
                  strokeWidth={2}
                />
              )}
            </button>
          );
        })}
      </div>

      {!hasHorizontalAnywhere && !hasVerticalAnywhere ? (
        <p className="text-center text-xs text-muted-foreground">
          No comparable radiation pattern data available.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col items-center gap-2">
            {horizontalSeries.length > 0 ? (
              <PolarChart
                label="Horizontal pattern comparison"
                series={horizontalSeries}
              />
            ) : (
              <PlaceholderChart
                label="Horizontal pattern comparison"
                empty={hasAnyVisible ? "no-data" : "all-hidden"}
              />
            )}
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Horizontal
            </span>
          </div>
          <div className="flex flex-col items-center gap-2">
            {verticalSeries.length > 0 ? (
              <PolarChart
                label="Vertical pattern comparison"
                series={verticalSeries}
              />
            ) : (
              <PlaceholderChart
                label="Vertical pattern comparison"
                empty={hasAnyVisible ? "no-data" : "all-hidden"}
              />
            )}
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Vertical
            </span>
          </div>
        </div>
      )}

      <section
        aria-label="Pattern comparison metadata"
        className="border-t border-border pt-4"
      >
        <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Metadata
        </h3>
        <PatternComparisonTable patterns={patterns} visibility={visibility} />
      </section>
    </DialogContent>
  );
}

function PlaceholderChart({
  label,
  empty,
}: {
  label: string;
  empty: "no-data" | "all-hidden";
}) {
  return (
    <div
      role="img"
      aria-label={`${label} (no data)`}
      className="flex aspect-square w-full max-w-md items-center justify-center rounded-lg border border-dashed border-border bg-surface-2/40 text-xs text-muted-foreground"
    >
      {empty === "all-hidden" ? "All patterns hidden" : "No data"}
    </div>
  );
}
