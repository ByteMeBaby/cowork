import { Radio } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import type { RadiationDataPoint } from "../types";

export interface PolarSeries {
  name: string;
  color: string;
  points: RadiationDataPoint[];
  style?: "solid" | "dashed";
}

interface PolarChartProps {
  /** One or more series to plot. */
  series?: PolarSeries[];
  /** Single-series convenience: equivalent to series=[{name: label, color: --chart-1, points: data}]. */
  data?: RadiationDataPoint[];
  /** Optional label used as the aria-label for the chart container. */
  label?: string;
  /** Override the radial scale max in dB. Auto-computed if omitted. */
  maxAttenuation?: number;
  /** Show the dashed −3 dB half-power reference ring. Default true. */
  showHalfPowerRing?: boolean;
  /** Render the legend below the chart. Default true when 2+ series. */
  showLegend?: boolean;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = 132;
const LABEL_OFFSET = 14;

function polarToCartesian(
  angleDeg: number,
  attDb: number,
  maxDb: number,
): Pt {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const r = RADIUS * Math.max(0, 1 - attDb / maxDb);
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
}

function ringPoint(angleDeg: number, radius: number): Pt {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad),
  };
}

function computeMaxDb(
  series: PolarSeries[],
  override: number | undefined,
): number {
  if (override !== undefined && override > 0) {
    return override;
  }
  let max = 0;
  for (const s of series) {
    for (const p of s.points) {
      if (p.attenuation > max) {
        max = p.attenuation;
      }
    }
  }
  if (max <= 0) {
    return 30;
  }
  return Math.ceil(max / 10) * 10;
}

function buildClosedCatmullRomPath(points: Pt[]): string {
  const n = points.length;
  if (n === 0) {
    return "";
  }
  if (n === 1) {
    const only = points[0];
    if (!only) {
      return "";
    }
    return `M ${only.x.toFixed(2)} ${only.y.toFixed(2)}`;
  }
  if (n === 2) {
    const a = points[0];
    const b = points[1];
    if (!a || !b) {
      return "";
    }
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)} Z`;
  }
  const first = points[0];
  if (!first) {
    return "";
  }
  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    if (!p0 || !p1 || !p2 || !p3) {
      continue;
    }
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  d += " Z";
  return d;
}

function buildAngleMap(points: RadiationDataPoint[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const p of points) {
    const a = ((Math.round(p.angle) % 360) + 360) % 360;
    map.set(a, p.attenuation);
  }
  return map;
}

function lookupAt(
  map: Map<number, number>,
  angleDeg: number,
): number | undefined {
  if (map.size === 0) {
    return undefined;
  }
  const rounded = ((Math.round(angleDeg) % 360) + 360) % 360;
  const direct = map.get(rounded);
  if (direct !== undefined) {
    return direct;
  }
  let lower = -1;
  let upper = -1;
  for (let d = 1; d < 360; d += 1) {
    const a = (rounded - d + 360) % 360;
    if (map.has(a)) {
      lower = a;
      break;
    }
  }
  for (let d = 1; d < 360; d += 1) {
    const a = (rounded + d) % 360;
    if (map.has(a)) {
      upper = a;
      break;
    }
  }
  if (lower === -1 && upper === -1) {
    return undefined;
  }
  if (lower === -1) {
    return map.get(upper);
  }
  if (upper === -1) {
    return map.get(lower);
  }
  const lowerVal = map.get(lower);
  const upperVal = map.get(upper);
  if (lowerVal === undefined || upperVal === undefined) {
    return undefined;
  }
  const span = ((upper - lower + 360) % 360) || 1;
  const offset = (rounded - lower + 360) % 360;
  const t = offset / span;
  return lowerVal + (upperVal - lowerVal) * t;
}

interface PreparedSeries {
  name: string;
  color: string;
  style: "solid" | "dashed";
  pathD: string;
  angleMap: Map<number, number>;
  isEmpty: boolean;
}

function prepareSeries(input: PolarSeries[], maxDb: number): PreparedSeries[] {
  return input.map((s) => {
    const sorted = [...s.points].sort((a, b) => a.angle - b.angle);
    const cartesian = sorted.map((p) =>
      polarToCartesian(p.angle, Math.min(p.attenuation, maxDb), maxDb),
    );
    return {
      name: s.name,
      color: s.color,
      style: s.style ?? "solid",
      pathD: buildClosedCatmullRomPath(cartesian),
      angleMap: buildAngleMap(sorted),
      isEmpty: sorted.length === 0,
    };
  });
}

function angleAxisAnchor(angleDeg: number): {
  textAnchor: "start" | "end" | "middle";
  dy: string;
} {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  let textAnchor: "start" | "end" | "middle" = "middle";
  if (cos > 0.3) {
    textAnchor = "start";
  } else if (cos < -0.3) {
    textAnchor = "end";
  }
  let dy = "0.32em";
  if (sin < -0.3) {
    dy = "0em";
  } else if (sin > 0.3) {
    dy = "0.7em";
  }
  return { textAnchor, dy };
}

export function PolarChart({
  series,
  data,
  label = "Radiation pattern",
  maxAttenuation,
  showHalfPowerRing = true,
  showLegend,
  className,
}: PolarChartProps) {
  const reactId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverAngle, setHoverAngle] = useState<number | undefined>(undefined);
  const [tooltipPos, setTooltipPos] = useState<Pt | undefined>(undefined);

  const resolvedSeries = useMemo<PolarSeries[]>(() => {
    if (series && series.length > 0) {
      return series;
    }
    if (data && data.length > 0) {
      return [
        {
          name: label,
          color: "var(--chart-1)",
          points: data,
        },
      ];
    }
    return [];
  }, [series, data, label]);

  const maxDb = useMemo(
    () => computeMaxDb(resolvedSeries, maxAttenuation),
    [resolvedSeries, maxAttenuation],
  );

  const prepared = useMemo(
    () => prepareSeries(resolvedSeries, maxDb),
    [resolvedSeries, maxDb],
  );

  const allEmpty = prepared.every((p) => p.isEmpty);
  const renderLegend = showLegend ?? prepared.length > 1;

  // Major rings every 10 dB, minor every 5 dB.
  const majorRings = useMemo(() => {
    const rings: { db: number; r: number }[] = [];
    for (let db = 10; db < maxDb; db += 10) {
      rings.push({ db, r: RADIUS * (1 - db / maxDb) });
    }
    return rings;
  }, [maxDb]);

  const minorRings = useMemo(() => {
    const rings: number[] = [];
    for (let db = 5; db < maxDb; db += 10) {
      rings.push(RADIUS * (1 - db / maxDb));
    }
    return rings;
  }, [maxDb]);

  const halfPowerRadius = RADIUS * (1 - 3 / maxDb);
  const angleTicks = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * SIZE;
    const dx = x - CENTER;
    const dy = y - CENTER;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS + 8) {
      setHoverAngle(undefined);
      setTooltipPos(undefined);
      return;
    }
    const rad = Math.atan2(dy, dx);
    const deg = ((rad * 180) / Math.PI + 90 + 360) % 360;
    setHoverAngle(Math.round(deg));
    setTooltipPos({ x, y });
  }

  function handlePointerLeave() {
    setHoverAngle(undefined);
    setTooltipPos(undefined);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const delta = e.key === "ArrowRight" ? 1 : -1;
      const next = ((hoverAngle ?? 0) + delta + 360) % 360;
      setHoverAngle(next);
      const ringR = RADIUS + 4;
      setTooltipPos(ringPoint(next, ringR));
    } else if (e.key === "Escape") {
      setHoverAngle(undefined);
      setTooltipPos(undefined);
    }
  }

  const indicator = hoverAngle !== undefined ? ringPoint(hoverAngle, RADIUS + 4) : undefined;

  return (
    <div
      role="img"
      aria-label={label}
      tabIndex={0}
      className={`group mx-auto w-full max-w-md focus:outline-none ${className ?? ""}`}
      onKeyDown={handleKeyDown}
    >
      <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`}
        aria-hidden="true"
        className="block h-auto w-full"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <defs>
          <filter id={`${reactId}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
          {prepared.map((p, i) => (
            <radialGradient
              key={`${reactId}-grad-${String(i)}`}
              id={`${reactId}-grad-${String(i)}`}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <stop offset="0%" stopColor={p.color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={p.color} stopOpacity="0.06" />
            </radialGradient>
          ))}
        </defs>

        {/* Spokes */}
        {angleTicks.map((angle) => {
          const end = ringPoint(angle, RADIUS);
          return (
            <line
              key={`spoke-${String(angle)}`}
              x1={CENTER}
              y1={CENTER}
              x2={end.x}
              y2={end.y}
              stroke="var(--border)"
              strokeOpacity={0.6}
              strokeWidth={1}
            />
          );
        })}

        {/* Minor rings */}
        {minorRings.map((r, i) => (
          <circle
            key={`minor-${String(i)}`}
            cx={CENTER}
            cy={CENTER}
            r={r}
            fill="none"
            stroke="var(--border)"
            strokeOpacity={0.5}
            strokeDasharray="2 4"
            strokeWidth={1}
          />
        ))}

        {/* Major rings */}
        {majorRings.map((ring) => (
          <circle
            key={`major-${String(ring.db)}`}
            cx={CENTER}
            cy={CENTER}
            r={ring.r}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}

        {/* Half-power ring */}
        {showHalfPowerRing && halfPowerRadius > 0 && (
          <circle
            cx={CENTER}
            cy={CENTER}
            r={halfPowerRadius}
            fill="none"
            stroke="var(--primary)"
            strokeOpacity={0.55}
            strokeDasharray="4 4"
            strokeWidth={1}
          />
        )}

        {/* Outer frame */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />

        {/* Center marker */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={1.75}
          fill="var(--muted-foreground)"
        />

        {/* Series: glow + fill + stroke */}
        {prepared.map((p, i) => {
          if (p.isEmpty || p.pathD === "") {
            return null;
          }
          const gradId = `${reactId}-grad-${String(i)}`;
          const glowId = `${reactId}-glow`;
          const dashArray = p.style === "dashed" ? "6 4" : undefined;
          return (
            <g key={`series-${String(i)}`}>
              <path
                d={p.pathD}
                fill="none"
                stroke={p.color}
                strokeOpacity={0.28}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                filter={`url(#${glowId})`}
              />
              <path
                d={p.pathD}
                fill={`url(#${gradId})`}
                stroke="none"
              />
              <path
                d={p.pathD}
                fill="none"
                stroke={p.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={dashArray}
                style={{ transition: "d var(--motion-slow) var(--ease-out-soft)" }}
              />
            </g>
          );
        })}

        {/* Half-power label */}
        {showHalfPowerRing && halfPowerRadius > 0 && (
          <text
            x={CENTER + 4}
            y={CENTER - halfPowerRadius - 2}
            fontSize={9}
            fill="var(--primary)"
            fillOpacity={0.85}
            fontWeight={500}
            style={{ pointerEvents: "none" }}
          >
            −3 dB
          </text>
        )}

        {/* dB labels on major rings */}
        {majorRings.map((ring) => (
          <text
            key={`db-label-${String(ring.db)}`}
            x={CENTER + 4}
            y={CENTER - ring.r - 2}
            fontSize={9}
            fill="var(--muted-foreground)"
            style={{ pointerEvents: "none", fontVariantNumeric: "tabular-nums" }}
          >
            −{String(ring.db)} dB
          </text>
        ))}

        {/* Angle labels */}
        {angleTicks.map((angle) => {
          const pos = ringPoint(angle, RADIUS + LABEL_OFFSET);
          const { textAnchor, dy } = angleAxisAnchor(angle);
          return (
            <text
              key={`angle-label-${String(angle)}`}
              x={pos.x}
              y={pos.y}
              fontSize={11}
              fill="var(--muted-foreground)"
              fontWeight={500}
              textAnchor={textAnchor}
              dy={dy}
              style={{ pointerEvents: "none", fontVariantNumeric: "tabular-nums" }}
            >
              {String(angle)}°
            </text>
          );
        })}

        {/* Hover indicator line */}
        {indicator && (
          <line
            x1={CENTER}
            y1={CENTER}
            x2={indicator.x}
            y2={indicator.y}
            stroke="var(--foreground)"
            strokeOpacity={0.4}
            strokeWidth={1}
            style={{ pointerEvents: "none" }}
          />
        )}
      </svg>

      {/* Tooltip overlay */}
      {hoverAngle !== undefined && tooltipPos && !allEmpty && (
        <PolarTooltip
          angle={hoverAngle}
          series={prepared}
          x={tooltipPos.x}
          y={tooltipPos.y}
        />
      )}

      {/* Empty state overlay */}
      {allEmpty && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Radio className="h-7 w-7 opacity-60" strokeWidth={1.75} />
          <span className="text-xs font-medium">No pattern data</span>
        </div>
      )}
      </div>

      {/* Legend */}
      {renderLegend && !allEmpty && (
        <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {prepared.map((p, i) => (
            <li
              key={`legend-${String(i)}`}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                aria-hidden
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span className="text-foreground">{p.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface PolarTooltipProps {
  angle: number;
  series: PreparedSeries[];
  x: number;
  y: number;
}

function PolarTooltip({ angle, series, x, y }: PolarTooltipProps) {
  // Position the tooltip in chart-pixel space, then translate via percentage of the SVG's width.
  const left = (x / SIZE) * 100;
  const top = (y / SIZE) * 100;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-md border border-border-strong bg-popover px-2.5 py-1.5 text-xs shadow-lg"
      style={{ left: `${String(left)}%`, top: `${String(top)}%` }}
    >
      <div
        className="text-muted-foreground"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {String(angle)}°
      </div>
      <ul className="mt-0.5 space-y-0.5">
        {series.map((s, i) => {
          const value = lookupAt(s.angleMap, angle);
          return (
            <li key={`tt-${String(i)}`} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-foreground">{s.name}</span>
              <span
                className="ml-auto text-foreground tabular-nums"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {value === undefined ? "—" : `−${value.toFixed(1)} dB`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

