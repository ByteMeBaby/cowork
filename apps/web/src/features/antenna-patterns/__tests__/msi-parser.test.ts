import { parseMsiFile, msiToAntennaPattern } from "../msi-parser";

function buildRadiationLines(count: number): string {
  return Array.from(
    { length: count },
    (_, i) => `${String(i)} ${(i * 0.1).toFixed(2)}`,
  ).join("\n");
}

const MINIMAL_MSI = [
  "NAME Test Antenna",
  "MAKE TestMake",
  "FREQUENCY 5.15–5.87 GHz",
  "GAIN 25 dBi",
  "TILT 2",
  "COMMENT Test comment",
  "HORIZONTAL 360",
  buildRadiationLines(360),
  "VERTICAL 360",
  buildRadiationLines(360),
].join("\n");

describe("parseMsiFile", () => {
  it("parses NAME field", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.name).toBe("Test Antenna");
  });

  it("parses MAKE field", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.make).toBe("TestMake");
  });

  it("parses FREQUENCY field", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.frequency).toBe("5.15-5.87 GHz");
  });

  it("parses GAIN with dBi unit", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.gain).toBe(25);
    expect(result.gainUnit).toBe("dBi");
  });

  it("parses GAIN with dBd unit", () => {
    const content = MINIMAL_MSI.replace("GAIN 25 dBi", "GAIN 15 dBd");
    const result = parseMsiFile(content);
    expect(result.gain).toBe(15);
    expect(result.gainUnit).toBe("dBd");
  });

  it("parses decimal GAIN value", () => {
    const content = MINIMAL_MSI.replace("GAIN 25 dBi", "GAIN 17.5 dBi");
    const result = parseMsiFile(content);
    expect(result.gain).toBe(17.5);
  });

  it("defaults to dBi when no unit specified", () => {
    const content = MINIMAL_MSI.replace("GAIN 25 dBi", "GAIN 25");
    const result = parseMsiFile(content);
    expect(result.gain).toBe(25);
    expect(result.gainUnit).toBe("dBi");
  });

  it("parses numeric TILT value", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.tilt).toBe("2");
  });

  it("parses empty TILT as empty string", () => {
    const content = MINIMAL_MSI.replace("TILT 2", "TILT ");
    const result = parseMsiFile(content);
    expect(result.tilt).toBe("");
  });

  it("parses COMMENT field", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.comment).toBe("Test comment");
  });

  it("parses empty COMMENT as empty string", () => {
    const content = MINIMAL_MSI.replace("COMMENT Test comment", "COMMENT ");
    const result = parseMsiFile(content);
    expect(result.comment).toBe("");
  });

  it("parses HORIZONTAL radiation data", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.horizontalPattern).toHaveLength(360);
    expect(result.horizontalPattern[0]).toEqual({
      angle: 0,
      attenuation: 0,
    });
    expect(result.horizontalPattern[1]).toEqual({
      angle: 1,
      attenuation: 0.1,
    });
  });

  it("parses VERTICAL radiation data", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.verticalPattern).toHaveLength(360);
    expect(result.verticalPattern[0]).toEqual({
      angle: 0,
      attenuation: 0,
    });
  });

  it("handles Windows CRLF line endings", () => {
    const content = MINIMAL_MSI.replace(/\n/g, "\r\n");
    const result = parseMsiFile(content);
    expect(result.name).toBe("Test Antenna");
    expect(result.horizontalPattern).toHaveLength(360);
    expect(result.verticalPattern).toHaveLength(360);
  });

  it("handles lines with extra whitespace", () => {
    const content = MINIMAL_MSI.replace(
      "NAME Test Antenna",
      "NAME  Test Antenna  ",
    );
    const result = parseMsiFile(content);
    expect(result.name).toBe("Test Antenna");
  });

  it("normalizes en-dash to hyphen in frequency range", () => {
    const result = parseMsiFile(MINIMAL_MSI);
    expect(result.frequency).toBe("5.15-5.87 GHz");
  });

  it("handles frequency in MHz format", () => {
    const content = MINIMAL_MSI.replace(
      "FREQUENCY 5.15–5.87 GHz",
      "FREQUENCY 4900–6400 MHz",
    );
    const result = parseMsiFile(content);
    expect(result.frequency).toBe("4900-6400 MHz");
  });

  it("throws on empty file content", () => {
    expect(() => parseMsiFile("")).toThrow();
  });

  it("throws on missing HORIZONTAL section", () => {
    const content = [
      "NAME Test",
      "MAKE Test",
      "FREQUENCY 5 GHz",
      "GAIN 10 dBi",
      "TILT ",
      "COMMENT ",
      "VERTICAL 360",
      buildRadiationLines(360),
    ].join("\n");
    expect(() => parseMsiFile(content)).toThrow(/horizontal/i);
  });

  it("throws on missing VERTICAL section", () => {
    const content = [
      "NAME Test",
      "MAKE Test",
      "FREQUENCY 5 GHz",
      "GAIN 10 dBi",
      "TILT ",
      "COMMENT ",
      "HORIZONTAL 360",
      buildRadiationLines(360),
    ].join("\n");
    expect(() => parseMsiFile(content)).toThrow(/vertical/i);
  });

  it("parses radiation data with varying counts", () => {
    const content = [
      "NAME Test",
      "MAKE Test",
      "FREQUENCY 5 GHz",
      "GAIN 10 dBi",
      "TILT ",
      "COMMENT ",
      "HORIZONTAL 3",
      "0 1.5",
      "1 2.5",
      "2 3.5",
      "VERTICAL 3",
      "0 4.5",
      "1 5.5",
      "2 6.5",
    ].join("\n");
    const result = parseMsiFile(content);
    expect(result.horizontalPattern).toHaveLength(3);
    expect(result.verticalPattern).toHaveLength(3);
    expect(result.horizontalPattern[2]).toEqual({
      angle: 2,
      attenuation: 3.5,
    });
    expect(result.verticalPattern[0]).toEqual({
      angle: 0,
      attenuation: 4.5,
    });
  });
});

describe("msiToAntennaPattern", () => {
  const PARSED: ReturnType<typeof parseMsiFile> = {
    name: "B5 Airspan",
    make: "Airspan",
    frequency: "5.15-5.87 GHz",
    gain: 25,
    gainUnit: "dBi",
    tilt: "2",
    comment: "Test comment",
    horizontalPattern: [{ angle: 0, attenuation: 0.15 }],
    verticalPattern: [{ angle: 0, attenuation: 0.15 }],
  };

  it("maps parsed MSI fields to AntennaPattern", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(result.patternName).toBe("B5 Airspan");
    expect(result.antennaModel).toBe("Airspan");
    expect(result.bandMHz).toBe("5.15-5.87 GHz");
    expect(result.electricTiltExtracted).toBe("2");
    expect(result.comments).toBe("Test comment");
  });

  it("passes through dBi gain unchanged", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(result.gainDbi).toBe(25);
  });

  it("converts dBd to dBi by adding 2.15", () => {
    const parsed = { ...PARSED, gain: 15, gainUnit: "dBd" as const };
    const result = msiToAntennaPattern(parsed, "test.msi");
    expect(result.gainDbi).toBeCloseTo(17.15);
  });

  it("sets originalFileName from parameter", () => {
    const result = msiToAntennaPattern(PARSED, "Airspan B5.msi");
    expect(result.originalFileName).toBe("Airspan B5.msi");
  });

  it("generates a UUID for id", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(result.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("sets default values for fields not in MSI", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(result.hidden).toBe(false);
    expect(result.diagramType).toBe("Basic");
    expect(result.frequencyMHz).toBe("");
    expect(result.electricTiltCalc).toBe("");
    expect(result.patternCreator).toBe("");
    expect(result.channelType).toBe("");
    expect(result.version).toBe("");
  });

  it("sets creationDate to a valid ISO date string", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(new Date(result.creationDate).toISOString()).toBe(
      result.creationDate,
    );
  });

  it("attaches horizontalPattern and verticalPattern", () => {
    const result = msiToAntennaPattern(PARSED, "test.msi");
    expect(result.horizontalPattern).toEqual(PARSED.horizontalPattern);
    expect(result.verticalPattern).toEqual(PARSED.verticalPattern);
  });
});
