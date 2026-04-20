import { AlertTriangle } from "lucide-react";
import type { AntennaPattern } from "../types";
import { DiagramTypeChip } from "./diagram-type-chip";
import { PATTERN_FIELDS, type PatternField } from "./pattern-fields";

interface PatternComparisonTableProps {
  patterns: AntennaPattern[];
  /** One boolean per pattern. Hidden patterns are dimmed and excluded from
   *  the diff calculation. Defaults to all visible. */
  visibility?: boolean[];
  className?: string;
}

export function PatternComparisonTable({
  patterns,
  visibility,
  className,
}: PatternComparisonTableProps) {
  const visible = patterns.map((_, i) => visibility?.[i] ?? true);
  const visiblePatterns = patterns.filter((_, i) => visible[i] === true);

  const visibleDiagramTypes = new Set(
    visiblePatterns.map((p) => p.diagramType),
  );
  const diagramTypesDiffer = visibleDiagramTypes.size > 1;

  return (
    <div className={`space-y-3 ${className ?? ""}`}>
      {diagramTypesDiffer && (
        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-foreground">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
          <span>
            These patterns have{" "}
            <strong className="font-semibold">different diagram types</strong>
            {" "}— comparing across diagram types is comparing different things.
            See the glossary.
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th
                scope="col"
                className="w-[22%] py-2 pr-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Field
              </th>
              {patterns.map((p, i) => (
                <th
                  key={p.id}
                  scope="col"
                  className={`py-2 pr-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground ${
                    visible[i] === true ? "" : "opacity-40"
                  }`}
                >
                  {p.patternName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PATTERN_FIELDS.map((field) => (
              <ComparisonRow
                key={field.key}
                field={field}
                patterns={patterns}
                visible={visible}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ComparisonRowProps {
  field: PatternField;
  patterns: AntennaPattern[];
  visible: boolean[];
}

function ComparisonRow({ field, patterns, visible }: ComparisonRowProps) {
  const formatted = patterns.map((p) => field.format(p));
  const visibleValues = formatted
    .map((v, i) => ({ value: v.trim(), visible: visible[i] === true }))
    .filter((v) => v.visible)
    .map((v) => v.value);

  const distinctVisible = new Set(visibleValues);
  const differs = distinctVisible.size > 1;
  const isDiagramTypeRow = field.kind === "diagram-type";
  const emphasizeDiff = differs && isDiagramTypeRow;

  return (
    <tr
      className={`border-b border-border/60 last:border-b-0 ${
        emphasizeDiff ? "bg-warning/5" : ""
      }`}
    >
      <th
        scope="row"
        className="py-1.5 pr-4 text-left text-xs font-medium text-muted-foreground"
      >
        {field.label}
      </th>
      {patterns.map((p, i) => {
        const isVisible = visible[i] === true;
        const value = formatted[i] ?? "";
        return (
          <td
            key={p.id}
            className={`py-1.5 pr-4 align-top text-foreground tabular-nums ${
              isVisible ? "" : "opacity-40"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <ValueCell field={field} pattern={p} value={value} />
              {differs && isVisible && (
                <AlertTriangle
                  aria-label="differs"
                  className={`size-3 ${
                    emphasizeDiff ? "text-warning" : "text-muted-foreground/60"
                  }`}
                />
              )}
            </span>
          </td>
        );
      })}
    </tr>
  );
}

function ValueCell({
  field,
  pattern,
  value,
}: {
  field: PatternField;
  pattern: AntennaPattern;
  value: string;
}) {
  if (value === "") {
    return <span className="text-muted-foreground/50">—</span>;
  }
  if (field.kind === "diagram-type") {
    return <DiagramTypeChip type={pattern.diagramType} />;
  }
  return <span className="break-words">{value}</span>;
}
