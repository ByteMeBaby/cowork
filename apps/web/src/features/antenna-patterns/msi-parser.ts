import type {
  AntennaPattern,
  MsiParseResult,
  RadiationDataPoint,
} from "./types";

function parseHeaderValue(line: string, prefix: string): string {
  return line
    .slice(prefix.length)
    .trim()
    .replace(/[\u2013\u2014\u2012]/g, "-");
}

function parseRadiationData(
  lines: string[],
  startIndex: number,
  count: number,
): RadiationDataPoint[] {
  const data: RadiationDataPoint[] = [];
  for (let i = 0; i < count; i++) {
    const line = lines[startIndex + i];
    if (line === undefined) {
      throw new Error(
        `Expected ${String(count)} radiation data lines but found only ${String(i)}`,
      );
    }
    const parts = line.trim().split(/\s+/);
    const angle = Number(parts[0]);
    const attenuation = Number(parts[1]);
    if (Number.isNaN(angle) || Number.isNaN(attenuation)) {
      throw new Error(
        `Invalid radiation data at line ${String(startIndex + i)}: "${line}"`,
      );
    }
    data.push({ angle, attenuation });
  }
  return data;
}

function parseGain(value: string): { gain: number; gainUnit: "dBi" | "dBd" } {
  const trimmed = value.trim();
  if (trimmed.toLowerCase().endsWith("dbd")) {
    return {
      gain: Number(trimmed.slice(0, -3).trim()),
      gainUnit: "dBd",
    };
  }
  if (trimmed.toLowerCase().endsWith("dbi")) {
    return {
      gain: Number(trimmed.slice(0, -3).trim()),
      gainUnit: "dBi",
    };
  }
  return { gain: Number(trimmed), gainUnit: "dBi" };
}

export function parseMsiFile(content: string): MsiParseResult {
  if (content.trim() === "") {
    throw new Error("MSI file is empty");
  }

  const lines = content.replace(/\r\n/g, "\n").split("\n");

  let name = "";
  let make = "";
  let frequency = "";
  let gainValue = 0;
  let gainUnit: "dBi" | "dBd" = "dBi";
  let tilt = "";
  let comment = "";
  let horizontalPattern: RadiationDataPoint[] | undefined;
  let verticalPattern: RadiationDataPoint[] | undefined;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line === undefined) {
      break;
    }
    const trimmed = line.trim();

    if (trimmed.startsWith("NAME ")) {
      name = parseHeaderValue(trimmed, "NAME ");
    } else if (trimmed.startsWith("MAKE ")) {
      make = parseHeaderValue(trimmed, "MAKE ");
    } else if (trimmed.startsWith("FREQUENCY ")) {
      frequency = parseHeaderValue(trimmed, "FREQUENCY ");
    } else if (trimmed.startsWith("GAIN ")) {
      const parsed = parseGain(parseHeaderValue(trimmed, "GAIN "));
      gainValue = parsed.gain;
      gainUnit = parsed.gainUnit;
    } else if (trimmed.startsWith("TILT")) {
      tilt = parseHeaderValue(trimmed, "TILT");
    } else if (trimmed.startsWith("COMMENT")) {
      comment = parseHeaderValue(trimmed, "COMMENT");
    } else if (trimmed.startsWith("HORIZONTAL")) {
      const count = Number(trimmed.split(/\s+/)[1]);
      horizontalPattern = parseRadiationData(lines, i + 1, count);
      i += count;
    } else if (trimmed.startsWith("VERTICAL")) {
      const count = Number(trimmed.split(/\s+/)[1]);
      verticalPattern = parseRadiationData(lines, i + 1, count);
      i += count;
    }

    i++;
  }

  if (!horizontalPattern) {
    throw new Error("Missing HORIZONTAL radiation data section");
  }
  if (!verticalPattern) {
    throw new Error("Missing VERTICAL radiation data section");
  }

  return {
    name,
    make,
    frequency,
    gain: gainValue,
    gainUnit,
    tilt,
    comment,
    horizontalPattern,
    verticalPattern,
  };
}

export function msiToAntennaPattern(
  parsed: MsiParseResult,
  fileName: string,
): AntennaPattern {
  const gainDbi = parsed.gainUnit === "dBd" ? parsed.gain + 2.15 : parsed.gain;

  return {
    id: crypto.randomUUID(),
    hidden: false,
    creationDate: new Date().toISOString(),
    patternName: parsed.name,
    diagramType: "Basic",
    antennaModel: parsed.make,
    bandMHz: parsed.frequency,
    frequencyMHz: "",
    gainDbi,
    electricTiltExtracted: parsed.tilt,
    electricTiltCalc: "",
    patternCreator: "",
    originalFileName: fileName,
    channelType: "",
    version: "",
    comments: parsed.comment,
    horizontalPattern: parsed.horizontalPattern,
    verticalPattern: parsed.verticalPattern,
  };
}
