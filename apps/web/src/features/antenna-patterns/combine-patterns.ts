import type { AntennaPattern, DiagramType, RadiationDataPoint } from "./types";

export type CombineOperation = "envelope" | "average" | "difference";

export interface CombineOptions {
  operation: CombineOperation;
  patternName?: string;
  comments?: string;
}

export const COMBINE_OPERATIONS: {
  value: CombineOperation;
  label: string;
  description: string;
}[] = [
  {
    value: "envelope",
    label: "Envelope",
    description:
      "Worst-case radiation: lowest attenuation at each angle (min).",
  },
  {
    value: "average",
    label: "Average",
    description: "Mean of the two attenuations at each angle.",
  },
  {
    value: "difference",
    label: "Difference",
    description: "Absolute difference of the two attenuations at each angle.",
  },
];

const DIAGRAM_TYPE_FOR_OPERATION: Record<CombineOperation, DiagramType> = {
  envelope: "ENV",
  average: "ENV",
  difference: "Basic",
};

export function diagramTypeForOperation(op: CombineOperation): DiagramType {
  return DIAGRAM_TYPE_FOR_OPERATION[op];
}

function dedupeByAngle(
  points: RadiationDataPoint[],
): RadiationDataPoint[] {
  const result: RadiationDataPoint[] = [];
  for (const p of points) {
    const lastIndex = result.length - 1;
    const last = result[lastIndex];
    if (last?.angle === p.angle) {
      // last write wins
      result[lastIndex] = p;
    } else {
      result.push(p);
    }
  }
  return result;
}

function interpolateAt(
  sortedPoints: RadiationDataPoint[],
  angle: number,
): number {
  const first = sortedPoints[0];
  if (first === undefined) {
    return 0;
  }
  const last = sortedPoints[sortedPoints.length - 1];
  if (last === undefined || sortedPoints.length === 1) {
    return first.attenuation;
  }
  if (angle <= first.angle) {
    return first.attenuation;
  }
  if (angle >= last.angle) {
    return last.attenuation;
  }
  // Linear scan — sufficient for typical 360-point patterns called once per
  // angle in the union; the union is built from these same points so the
  // typical case is a direct hit.
  for (let i = 1; i < sortedPoints.length; i += 1) {
    const upper = sortedPoints[i];
    const lower = sortedPoints[i - 1];
    if (upper === undefined || lower === undefined) {
      continue;
    }
    if (upper.angle >= angle) {
      if (upper.angle === angle) {
        return upper.attenuation;
      }
      const span = upper.angle - lower.angle;
      const t = (angle - lower.angle) / span;
      return lower.attenuation + t * (upper.attenuation - lower.attenuation);
    }
  }
  return last.attenuation;
}

function applyOperation(a: number, b: number, op: CombineOperation): number {
  if (op === "envelope") {
    // Worst-case radiation = lowest attenuation
    return Math.min(a, b);
  }
  if (op === "average") {
    return (a + b) / 2;
  }
  return Math.abs(a - b);
}

/**
 * Combine two radiation pattern slices into a third using the given operation.
 *
 * The two source arrays may have different angle samplings. The result is
 * defined on the union of all angles, with each source's value at that angle
 * interpolated linearly between the two nearest known points.
 */
export function combineRadiationData(
  a: RadiationDataPoint[],
  b: RadiationDataPoint[],
  op: CombineOperation,
): RadiationDataPoint[] {
  if (a.length === 0 || b.length === 0) {
    return [];
  }
  const sortedA = dedupeByAngle([...a].sort((p, q) => p.angle - q.angle));
  const sortedB = dedupeByAngle([...b].sort((p, q) => p.angle - q.angle));

  const angleSet = new Set<number>();
  for (const p of sortedA) {
    angleSet.add(p.angle);
  }
  for (const p of sortedB) {
    angleSet.add(p.angle);
  }
  const angles = [...angleSet].sort((p, q) => p - q);

  return angles.map((angle) => {
    const va = interpolateAt(sortedA, angle);
    const vb = interpolateAt(sortedB, angle);
    return { angle, attenuation: applyOperation(va, vb, op) };
  });
}

function defaultPatternName(
  a: AntennaPattern,
  b: AntennaPattern,
  op: CombineOperation,
): string {
  return `${a.patternName}_${b.patternName}_${op}`;
}

function defaultComments(
  a: AntennaPattern,
  b: AntennaPattern,
  op: CombineOperation,
): string {
  return `Combined from ${a.patternName} + ${b.patternName} using ${op}`;
}

export function defaultCombineName(
  a: AntennaPattern,
  b: AntennaPattern,
  op: CombineOperation,
): string {
  return defaultPatternName(a, b, op);
}

export function defaultCombineComments(
  a: AntennaPattern,
  b: AntennaPattern,
  op: CombineOperation,
): string {
  return defaultComments(a, b, op);
}

/**
 * Build a derived AntennaPattern from two sources by applying the chosen
 * operation to both pattern slices. Inherits source metadata where the two
 * sources agree, otherwise leaves the field empty.
 */
export function combinePatterns(
  a: AntennaPattern,
  b: AntennaPattern,
  options: CombineOptions,
): AntennaPattern {
  const { operation } = options;
  const patternName =
    options.patternName ?? defaultPatternName(a, b, operation);
  const comments = options.comments ?? defaultComments(a, b, operation);

  const horizontalPattern =
    a.horizontalPattern && b.horizontalPattern
      ? combineRadiationData(a.horizontalPattern, b.horizontalPattern, operation)
      : undefined;
  const verticalPattern =
    a.verticalPattern && b.verticalPattern
      ? combineRadiationData(a.verticalPattern, b.verticalPattern, operation)
      : undefined;

  const sameModel = a.antennaModel === b.antennaModel;
  const sameBand = a.bandMHz === b.bandMHz;
  const sameFrequency = a.frequencyMHz === b.frequencyMHz;
  const sameTiltExtracted = a.electricTiltExtracted === b.electricTiltExtracted;
  const sameTiltCalc = a.electricTiltCalc === b.electricTiltCalc;
  const sameChannel = a.channelType === b.channelType;

  return {
    id: crypto.randomUUID(),
    hidden: false,
    creationDate: new Date().toISOString().slice(0, 10),
    patternName,
    diagramType: diagramTypeForOperation(operation),
    antennaModel: sameModel ? a.antennaModel : "",
    bandMHz: sameBand ? a.bandMHz : "",
    frequencyMHz: sameFrequency ? a.frequencyMHz : "",
    gainDbi: Math.max(a.gainDbi, b.gainDbi),
    electricTiltExtracted: sameTiltExtracted ? a.electricTiltExtracted : "",
    electricTiltCalc: sameTiltCalc ? a.electricTiltCalc : "",
    patternCreator: "co-work combine",
    originalFileName: "",
    channelType: sameChannel ? a.channelType : "",
    version: "",
    comments,
    horizontalPattern,
    verticalPattern,
  };
}
