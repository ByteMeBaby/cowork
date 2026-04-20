import type { AntennaPattern } from "../types";

export type PatternFieldKind = "text" | "number" | "boolean" | "date" | "diagram-type";

export interface PatternField {
  key: keyof AntennaPattern;
  label: string;
  kind: PatternFieldKind;
  /** Render the raw cell value as a display string for diff comparison. */
  format: (pattern: AntennaPattern) => string;
}

function formatDate(isoDate: string): string {
  if (isoDate === "") {
    return "";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${String(yyyy)}`;
}

/**
 * Spec-ordered list of pattern fields. The Pattern Detail View and the
 * Comparison Dialog both render their metadata tables from this list, so the
 * order and labels stay consistent.
 */
export const PATTERN_FIELDS: PatternField[] = [
  {
    key: "patternName",
    label: "Pattern name",
    kind: "text",
    format: (p) => p.patternName,
  },
  {
    key: "diagramType",
    label: "Diagram type",
    kind: "diagram-type",
    format: (p) => p.diagramType,
  },
  {
    key: "antennaModel",
    label: "Antenna model",
    kind: "text",
    format: (p) => p.antennaModel,
  },
  {
    key: "bandMHz",
    label: "Band MHz",
    kind: "text",
    format: (p) => p.bandMHz,
  },
  {
    key: "frequencyMHz",
    label: "Frequency MHz",
    kind: "text",
    format: (p) => p.frequencyMHz,
  },
  {
    key: "gainDbi",
    label: "Gain dBi",
    kind: "number",
    format: (p) => p.gainDbi.toFixed(2),
  },
  {
    key: "electricTiltExtracted",
    label: "Electric tilt (extracted)",
    kind: "text",
    format: (p) => p.electricTiltExtracted,
  },
  {
    key: "electricTiltCalc",
    label: "Electric tilt (calc)",
    kind: "text",
    format: (p) => p.electricTiltCalc,
  },
  {
    key: "patternCreator",
    label: "Pattern creator",
    kind: "text",
    format: (p) => p.patternCreator,
  },
  {
    key: "originalFileName",
    label: "Original file name",
    kind: "text",
    format: (p) => p.originalFileName,
  },
  {
    key: "channelType",
    label: "Channel type",
    kind: "text",
    format: (p) => p.channelType,
  },
  {
    key: "version",
    label: "Version",
    kind: "text",
    format: (p) => p.version,
  },
  {
    key: "comments",
    label: "Comments",
    kind: "text",
    format: (p) => p.comments,
  },
  {
    key: "hidden",
    label: "Hidden",
    kind: "boolean",
    format: (p) => (p.hidden ? "Yes" : "No"),
  },
  {
    key: "creationDate",
    label: "Creation date",
    kind: "date",
    format: (p) => formatDate(p.creationDate),
  },
];
