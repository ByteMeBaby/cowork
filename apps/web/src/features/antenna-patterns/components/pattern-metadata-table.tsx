import type { AntennaPattern } from "../types";
import { DiagramTypeChip } from "./diagram-type-chip";
import { PATTERN_FIELDS, type PatternField } from "./pattern-fields";

interface PatternMetadataTableProps {
  pattern: AntennaPattern;
  className?: string;
}

export function PatternMetadataTable({
  pattern,
  className,
}: PatternMetadataTableProps) {
  return (
    <dl
      className={`grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm ${className ?? ""}`}
    >
      {PATTERN_FIELDS.map((field) => (
        <FieldRow key={field.key} field={field} pattern={pattern} />
      ))}
    </dl>
  );
}

function FieldRow({
  field,
  pattern,
}: {
  field: PatternField;
  pattern: AntennaPattern;
}) {
  const value = field.format(pattern);
  return (
    <>
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground self-center">
        {field.label}
      </dt>
      <dd className="text-foreground tabular-nums break-words">
        {field.kind === "diagram-type" && value !== "" ? (
          <DiagramTypeChip type={pattern.diagramType} />
        ) : value === "" ? (
          <span className="text-muted-foreground/50">—</span>
        ) : (
          value
        )}
      </dd>
    </>
  );
}
