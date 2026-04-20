import type { DiagramType } from "../types";

interface DiagramTypeChipProps {
  type: DiagramType;
  className?: string;
}

const STYLES: Record<
  DiagramType,
  { background: string; color: string; ring: string }
> = {
  Basic: {
    background: "var(--diagram-basic-soft)",
    color: "var(--diagram-basic)",
    ring: "var(--diagram-basic)",
  },
  ENV: {
    background: "var(--diagram-env-soft)",
    color: "var(--diagram-env)",
    ring: "var(--diagram-env)",
  },
  ADI: {
    background: "var(--diagram-adi-soft)",
    color: "var(--diagram-adi)",
    ring: "var(--diagram-adi)",
  },
};

export function DiagramTypeChip({ type, className }: DiagramTypeChipProps) {
  const style = STYLES[type];
  return (
    <span
      className={`inline-flex h-5 items-center gap-1.5 rounded-md px-2 text-[10px] font-semibold uppercase tracking-wider ${className ?? ""}`}
      style={{ backgroundColor: style.background, color: style.color }}
    >
      <span
        aria-hidden
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: style.ring }}
      />
      {type}
    </span>
  );
}
