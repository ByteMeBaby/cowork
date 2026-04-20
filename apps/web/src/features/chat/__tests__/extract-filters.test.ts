import { extractFilterTokens } from "../extract-filters";
import type { Token } from "../types";

describe("extractFilterTokens", () => {
  it("returns empty array for no tokens", () => {
    expect(extractFilterTokens([])).toEqual([]);
  });

  it("maps a known fieldTypeId to its column accessor key", () => {
    const tokens: Token[] = [
      {
        id: "tok-1",
        fieldTypeId: "diagram-type",
        value: "ADI",
        label: "Diagram Type: ADI",
      },
    ];

    expect(extractFilterTokens(tokens)).toEqual([
      { columnId: "diagramType", value: "ADI", label: "Diagram Type: ADI" },
    ]);
  });

  it("maps multiple tokens from different fields", () => {
    const tokens: Token[] = [
      {
        id: "tok-1",
        fieldTypeId: "diagram-type",
        value: "ADI",
        label: "Diagram Type: ADI",
      },
      {
        id: "tok-2",
        fieldTypeId: "band-mhz",
        value: "700",
        label: "Band MHz: 700",
      },
      {
        id: "tok-3",
        fieldTypeId: "pattern-name",
        value: "K742215",
        label: "K742215",
      },
    ];

    const filters = extractFilterTokens(tokens);
    expect(filters).toHaveLength(3);
    expect(filters[0]).toEqual({
      columnId: "diagramType",
      value: "ADI",
      label: "Diagram Type: ADI",
    });
    expect(filters[1]).toEqual({
      columnId: "bandMHz",
      value: "700",
      label: "Band MHz: 700",
    });
    expect(filters[2]).toEqual({
      columnId: "patternName",
      value: "K742215",
      label: "K742215",
    });
  });

  it("skips tokens with unknown fieldTypeIds", () => {
    const tokens: Token[] = [
      {
        id: "tok-1",
        fieldTypeId: "unknown-field",
        value: "foo",
        label: "foo",
      },
      {
        id: "tok-2",
        fieldTypeId: "diagram-type",
        value: "ENV",
        label: "Diagram Type: ENV",
      },
    ];

    const filters = extractFilterTokens(tokens);
    expect(filters).toHaveLength(1);
    expect(filters[0]).toEqual({
      columnId: "diagramType",
      value: "ENV",
      label: "Diagram Type: ENV",
    });
  });

  it("maps all supported field types", () => {
    const fieldMappings: [string, string][] = [
      ["pattern-name", "patternName"],
      ["hidden", "hidden"],
      ["creation-date", "creationDate"],
      ["diagram-type", "diagramType"],
      ["antenna-model", "antennaModel"],
      ["band-mhz", "bandMHz"],
      ["frequency-mhz", "frequencyMHz"],
      ["gain-dbi", "gainDbi"],
      ["pattern-creator", "patternCreator"],
      ["original-file", "originalFileName"],
      ["channel-type", "channelType"],
      ["version", "version"],
      ["comments", "comments"],
    ];

    for (const [fieldTypeId, expectedColumnId] of fieldMappings) {
      const tokens: Token[] = [
        { id: "tok", fieldTypeId, value: "test", label: "test" },
      ];
      const filters = extractFilterTokens(tokens);
      expect(filters).toHaveLength(1);
      expect(filters[0]?.columnId).toBe(expectedColumnId);
    }
  });
});
