import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import type { AntennaPattern } from "../types";
import { DiagramTypeChip } from "./diagram-type-chip";
import { PatternMetadataTable } from "./pattern-metadata-table";
import { PolarChart } from "./polar-chart";

interface PatternDialogProps {
  pattern: AntennaPattern | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PatternDialog({
  pattern,
  open,
  onOpenChange,
}: PatternDialogProps) {
  const hasHorizontal =
    pattern?.horizontalPattern !== undefined &&
    pattern.horizontalPattern.length > 0;
  const hasVertical =
    pattern?.verticalPattern !== undefined &&
    pattern.verticalPattern.length > 0;
  const hasAnyPattern = hasHorizontal || hasVertical;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {pattern && (
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <DiagramTypeChip type={pattern.diagramType} />
              <DialogTitle>{pattern.patternName}</DialogTitle>
            </div>
            <DialogDescription asChild>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                {pattern.frequencyMHz !== "" && (
                  <span>{pattern.frequencyMHz} MHz</span>
                )}
                <span className="font-medium text-foreground">
                  {pattern.gainDbi.toFixed(2)} dBi
                </span>
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col items-center gap-2">
              {hasHorizontal && pattern.horizontalPattern ? (
                <PolarChart
                  data={pattern.horizontalPattern}
                  label="Horizontal radiation pattern"
                />
              ) : (
                <PlaceholderChart label="Horizontal radiation pattern" />
              )}
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Horizontal
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              {hasVertical && pattern.verticalPattern ? (
                <PolarChart
                  data={pattern.verticalPattern}
                  label="Vertical radiation pattern"
                />
              ) : (
                <PlaceholderChart label="Vertical radiation pattern" />
              )}
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Vertical
              </span>
            </div>
          </div>
          {!hasAnyPattern && (
            <p className="text-center text-xs text-muted-foreground">
              No radiation pattern data available.
            </p>
          )}

          <section
            aria-label="Pattern metadata"
            className="border-t border-border pt-4"
          >
            <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Metadata
            </h3>
            <PatternMetadataTable pattern={pattern} />
          </section>
        </DialogContent>
      )}
    </Dialog>
  );
}

function PlaceholderChart({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} (no data)`}
      className="flex aspect-square w-full max-w-md items-center justify-center rounded-lg border border-dashed border-border bg-surface-2/40 text-xs text-muted-foreground"
    >
      No data
    </div>
  );
}
