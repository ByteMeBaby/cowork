import type { Token, TokenFilter } from "./types";

/**
 * Maps chat token field type IDs (kebab-case) to TanStack Table
 * column accessor keys (camelCase).
 */
const FIELD_TO_COLUMN: Record<string, string> = {
  "pattern-name": "patternName",
  hidden: "hidden",
  "creation-date": "creationDate",
  "diagram-type": "diagramType",
  "antenna-model": "antennaModel",
  "band-mhz": "bandMHz",
  "frequency-mhz": "frequencyMHz",
  "gain-dbi": "gainDbi",
  "pattern-creator": "patternCreator",
  "original-file": "originalFileName",
  "channel-type": "channelType",
  version: "version",
  comments: "comments",
};

/** Extract filter operations from chat tokens. */
export function extractFilterTokens(tokens: Token[]): TokenFilter[] {
  const filters: TokenFilter[] = [];
  for (const token of tokens) {
    const columnId = FIELD_TO_COLUMN[token.fieldTypeId];
    if (columnId !== undefined) {
      filters.push({
        columnId,
        value: token.value,
        label: token.label,
      });
    }
  }
  return filters;
}
