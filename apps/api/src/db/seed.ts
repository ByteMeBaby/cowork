import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { inArray } from "drizzle-orm";
import { db } from "./index";
import {
  antennaModelDetails,
  antennaPatterns,
  siteDeployments,
  sites,
  type NewAntennaModelDetail,
  type NewAntennaPattern,
  type NewSite,
} from "./schema";

const models: NewAntennaModelDetail[] = [
  {
    modelName: "742215",
    manufacturer: "Kathrein",
    antennaType: "Panel",
    frequencyRangeMHz: "698-960",
    maxGainDbi: 15.2,
    beamwidthHorizontal: 65,
    beamwidthVertical: 7.5,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "1398 × 310 × 152 mm",
    weightKg: 8.5,
    radomeIncluded: true,
    description:
      "Wideband low-band panel antenna for macro cell deployments. Supports LTE 700/800/900 with integrated electrical downtilt.",
  },
  {
    modelName: "742265",
    manufacturer: "Kathrein",
    antennaType: "Panel",
    frequencyRangeMHz: "1710-2690",
    maxGainDbi: 18.1,
    beamwidthHorizontal: 60,
    beamwidthVertical: 5.2,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "1350 × 310 × 152 mm",
    weightKg: 7.8,
    radomeIncluded: true,
    description:
      "High-band panel antenna for LTE 1800/2100/2600. Dual-band capable with independent electrical tilt per band.",
  },
  {
    modelName: "AIR 6449 B77D",
    manufacturer: "Ericsson",
    antennaType: "Active (mMIMO)",
    frequencyRangeMHz: "3400-3800",
    maxGainDbi: 25.0,
    beamwidthHorizontal: 90,
    beamwidthVertical: 9.0,
    polarization: "±45° X-pol",
    connectorType: "Integrated (fiber + power)",
    dimensions: "600 × 462 × 246 mm",
    weightKg: 20.0,
    radomeIncluded: true,
    description:
      "64T64R Massive MIMO active antenna for 5G NR mid-band (n78). Supports beamforming and 8-layer MU-MIMO.",
  },
  {
    modelName: "APXVAARR13_43-C-I20",
    manufacturer: "CommScope",
    antennaType: "Panel",
    frequencyRangeMHz: "698-960 / 1695-2690",
    maxGainDbi: 17.4,
    beamwidthHorizontal: 68,
    beamwidthVertical: 6.8,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "2476 × 330 × 168 mm",
    weightKg: 22.5,
    radomeIncluded: true,
    description:
      "Multi-band 4-port panel antenna covering low and high bands. Integrated AISG 2.0 RET for remote electrical tilt.",
  },
  {
    modelName: "A-HBQA-0408-VH",
    manufacturer: "Huawei",
    antennaType: "Panel",
    frequencyRangeMHz: "400-862",
    maxGainDbi: 11.5,
    beamwidthHorizontal: 88,
    beamwidthVertical: 14.0,
    polarization: "V/H Dual",
    connectorType: "7-16 DIN Female",
    dimensions: "1260 × 430 × 210 mm",
    weightKg: 12.0,
    radomeIncluded: true,
    description:
      "Wideband low-frequency antenna for UHF/P25/TETRA public safety deployments. Supports both vertical and horizontal polarization.",
  },
  {
    modelName: "TDJ-709016DEI-65RT4",
    manufacturer: "Tongyu",
    antennaType: "Panel",
    frequencyRangeMHz: "698-960 / 1710-2690",
    maxGainDbi: 16.8,
    beamwidthHorizontal: 58,
    beamwidthVertical: 6.5,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "1940 × 330 × 165 mm",
    weightKg: 15.0,
    radomeIncluded: true,
    description:
      "Dual-band multi-port panel antenna with 4T4R support per band. Built-in diplexer for simplified RF path.",
  },
  {
    modelName: "AAU5613",
    manufacturer: "Huawei",
    antennaType: "Active (mMIMO)",
    frequencyRangeMHz: "3300-3800",
    maxGainDbi: 24.5,
    beamwidthHorizontal: 110,
    beamwidthVertical: 10.0,
    polarization: "±45° X-pol",
    connectorType: "Integrated (fiber + power)",
    dimensions: "520 × 475 × 220 mm",
    weightKg: 19.0,
    radomeIncluded: true,
    description:
      "32T32R active antenna unit for 5G NR n78 band. Supports 200 MHz bandwidth with integrated baseband processing.",
  },
  {
    modelName: "LPX310-V",
    manufacturer: "RFS (Radio Frequency Systems)",
    antennaType: "Panel",
    frequencyRangeMHz: "3300-4200",
    maxGainDbi: 17.5,
    beamwidthHorizontal: 72,
    beamwidthVertical: 6.2,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "460 × 260 × 85 mm",
    weightKg: 3.2,
    radomeIncluded: true,
    description:
      "Compact C-band passive panel antenna for 5G NR deployments. Low PIM design rated to -153 dBc.",
  },
  {
    modelName: "HBX-6517DS-VTM",
    manufacturer: "CommScope",
    antennaType: "Panel",
    frequencyRangeMHz: "617-896",
    maxGainDbi: 14.8,
    beamwidthHorizontal: 78,
    beamwidthVertical: 8.2,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "1410 × 345 × 178 mm",
    weightKg: 9.7,
    radomeIncluded: true,
    description:
      "FirstNet-ready low-band antenna covering Band 14 (758-768 MHz). Supports 600/700/800 MHz with variable electrical tilt.",
  },
  {
    modelName: "80010862V01",
    manufacturer: "Kathrein (Ericsson)",
    antennaType: "Panel",
    frequencyRangeMHz: "694-960 / 1427-2690",
    maxGainDbi: 17.8,
    beamwidthHorizontal: 55,
    beamwidthVertical: 6.0,
    polarization: "±45° X-pol",
    connectorType: "4.3-10 Female",
    dimensions: "2160 × 370 × 185 mm",
    weightKg: 18.5,
    radomeIncluded: true,
    description:
      "Tri-band 8-port antenna supporting L-band (1427-1518 MHz) in addition to standard low/high bands. Ready for 5G DSS and supplemental downlink.",
  },
  {
    modelName: "OMN-0014-065-001",
    manufacturer: "PCTEL",
    antennaType: "Omni",
    frequencyRangeMHz: "698-2700",
    maxGainDbi: 6.5,
    beamwidthHorizontal: 360,
    beamwidthVertical: 20.0,
    polarization: "Vertical",
    connectorType: "N Female",
    dimensions: "850 × 38 mm (cylindrical)",
    weightKg: 0.9,
    radomeIncluded: true,
    description:
      "Wideband omnidirectional antenna for small cell and indoor DAS coverage. Ceiling or wall mount.",
  },
  {
    modelName: "MA-WB-BDHBKU13",
    manufacturer: "PCTEL / Maxrad",
    antennaType: "Omni",
    frequencyRangeMHz: "698-960 / 1710-2700",
    maxGainDbi: 5.0,
    beamwidthHorizontal: 360,
    beamwidthVertical: 25.0,
    polarization: "Vertical",
    connectorType: "N Female",
    dimensions: "432 × 25 mm (cylindrical)",
    weightKg: 0.4,
    radomeIncluded: true,
    description:
      "Compact dual-band omnidirectional antenna for small cell, IoT gateway, and rural fixed wireless deployments.",
  },
];

const siteRecords: NewSite[] = [
  {
    name: "Helsinki Central",
    lat: 60.1699,
    lng: 24.9384,
    address: "Mannerheimintie 12, 00100 Helsinki, Finland",
    siteType: "Rooftop",
    owner: "TeleNorth",
    status: "active",
  },
  {
    name: "Tampere Stadium North",
    lat: 61.4978,
    lng: 23.761,
    address: "Ratinankatu 2, 33100 Tampere, Finland",
    siteType: "Tower",
    owner: "TeleNorth",
    status: "active",
  },
  {
    name: "Espoo Tech Park",
    lat: 60.2055,
    lng: 24.6559,
    address: "Innopoli 3, 02150 Espoo, Finland",
    siteType: "Rooftop",
    owner: "BlueWave",
    status: "active",
  },
  {
    name: "Turku Harbor East",
    lat: 60.4518,
    lng: 22.2666,
    address: "Linnankatu 90, 20100 Turku, Finland",
    siteType: "Monopole",
    owner: "BlueWave",
    status: "active",
  },
  {
    name: "Oulu Airport",
    lat: 64.93,
    lng: 25.3543,
    address: "Lentokentäntie 200, 90460 Oulu, Finland",
    siteType: "Tower",
    owner: "TeleNorth",
    status: "active",
  },
  {
    name: "Rovaniemi Town Square",
    lat: 66.5039,
    lng: 25.7294,
    address: "Maakuntakatu 16, 96200 Rovaniemi, Finland",
    siteType: "Streetlight",
    owner: "BlueWave",
    status: "planned",
  },
  {
    name: "Jyväskylä University",
    lat: 62.231,
    lng: 25.7355,
    address: "Seminaarinkatu 15, 40014 Jyväskylä, Finland",
    siteType: "Indoor DAS",
    owner: "TeleNorth",
    status: "active",
  },
  {
    name: "Vaasa Industrial Zone",
    lat: 63.0951,
    lng: 21.6165,
    address: "Wolffintie 36, 65200 Vaasa, Finland",
    siteType: "Tower",
    owner: "BlueWave",
    status: "active",
  },
];

const deploymentMap: Record<string, string[]> = {
  "Helsinki Central": ["742265", "AAU5613", "AIR 6449 B77D"],
  "Tampere Stadium North": ["742215", "742265", "APXVAARR13_43-C-I20"],
  "Espoo Tech Park": ["AAU5613", "LPX310-V", "742265"],
  "Turku Harbor East": ["HBX-6517DS-VTM", "742215", "TDJ-709016DEI-65RT4"],
  "Oulu Airport": ["80010862V01", "AIR 6449 B77D", "AAU5613"],
  "Rovaniemi Town Square": ["MA-WB-BDHBKU13", "OMN-0014-065-001"],
  "Jyväskylä University": ["OMN-0014-065-001", "MA-WB-BDHBKU13"],
  "Vaasa Industrial Zone": [
    "TDJ-709016DEI-65RT4",
    "LPX310-V",
    "A-HBQA-0408-VH",
  ],
};

interface PatternSeed {
  modelName: string;
  patternName: string;
  diagramType: "Basic" | "ENV" | "ADI";
  bandMHz: string;
  frequencyMHz: string;
  electricTilt: string;
}

const patternRecords: PatternSeed[] = [
  {
    modelName: "742215",
    patternName: "742215_806MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "800",
    frequencyMHz: "806",
    electricTilt: "0",
  },
  {
    modelName: "742215",
    patternName: "742215_806MHz_0T_ENV",
    diagramType: "ENV",
    bandMHz: "800",
    frequencyMHz: "806",
    electricTilt: "0",
  },
  {
    modelName: "742265",
    patternName: "742265_2140MHz_2T_Basic",
    diagramType: "Basic",
    bandMHz: "2100",
    frequencyMHz: "2140",
    electricTilt: "2",
  },
  {
    modelName: "742265",
    patternName: "742265_2140MHz_2T_ENV",
    diagramType: "ENV",
    bandMHz: "2100",
    frequencyMHz: "2140",
    electricTilt: "2",
  },
  {
    modelName: "AIR 6449 B77D",
    patternName: "AIR6449_3550MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "3500",
    frequencyMHz: "3550",
    electricTilt: "0",
  },
  {
    modelName: "AIR 6449 B77D",
    patternName: "AIR6449_3550MHz_0T_ADI",
    diagramType: "ADI",
    bandMHz: "3500",
    frequencyMHz: "3550",
    electricTilt: "0",
  },
  {
    modelName: "APXVAARR13_43-C-I20",
    patternName: "APXVAARR13_2100MHz_4T_Basic",
    diagramType: "Basic",
    bandMHz: "2100",
    frequencyMHz: "2100",
    electricTilt: "4",
  },
  {
    modelName: "APXVAARR13_43-C-I20",
    patternName: "APXVAARR13_2100MHz_4T_ENV",
    diagramType: "ENV",
    bandMHz: "2100",
    frequencyMHz: "2100",
    electricTilt: "4",
  },
  {
    modelName: "A-HBQA-0408-VH",
    patternName: "A-HBQA_450MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "450",
    frequencyMHz: "450",
    electricTilt: "0",
  },
  {
    modelName: "TDJ-709016DEI-65RT4",
    patternName: "TDJ709016_900MHz_2T_Basic",
    diagramType: "Basic",
    bandMHz: "900",
    frequencyMHz: "900",
    electricTilt: "2",
  },
  {
    modelName: "TDJ-709016DEI-65RT4",
    patternName: "TDJ709016_900MHz_2T_ENV",
    diagramType: "ENV",
    bandMHz: "900",
    frequencyMHz: "900",
    electricTilt: "2",
  },
  {
    modelName: "AAU5613",
    patternName: "AAU5613_3550MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "3500",
    frequencyMHz: "3550",
    electricTilt: "0",
  },
  {
    modelName: "AAU5613",
    patternName: "AAU5613_3550MHz_0T_ADI",
    diagramType: "ADI",
    bandMHz: "3500",
    frequencyMHz: "3550",
    electricTilt: "0",
  },
  {
    modelName: "LPX310-V",
    patternName: "LPX310V_3700MHz_2T_Basic",
    diagramType: "Basic",
    bandMHz: "3700",
    frequencyMHz: "3700",
    electricTilt: "2",
  },
  {
    modelName: "LPX310-V",
    patternName: "LPX310V_3700MHz_2T_ENV",
    diagramType: "ENV",
    bandMHz: "3700",
    frequencyMHz: "3700",
    electricTilt: "2",
  },
  {
    modelName: "HBX-6517DS-VTM",
    patternName: "HBX6517_758MHz_2T_Basic",
    diagramType: "Basic",
    bandMHz: "750",
    frequencyMHz: "758",
    electricTilt: "2",
  },
  {
    modelName: "80010862V01",
    patternName: "80010862_1475MHz_2T_Basic",
    diagramType: "Basic",
    bandMHz: "1500",
    frequencyMHz: "1475",
    electricTilt: "2",
  },
  {
    modelName: "80010862V01",
    patternName: "80010862_1475MHz_2T_ENV",
    diagramType: "ENV",
    bandMHz: "1500",
    frequencyMHz: "1475",
    electricTilt: "2",
  },
  {
    modelName: "OMN-0014-065-001",
    patternName: "OMN0014_1800MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "1800",
    frequencyMHz: "1800",
    electricTilt: "0",
  },
  {
    modelName: "MA-WB-BDHBKU13",
    patternName: "MAWB_900MHz_0T_Basic",
    diagramType: "Basic",
    bandMHz: "900",
    frequencyMHz: "900",
    electricTilt: "0",
  },
];

interface RadiationPoint {
  angle: number;
  attenuation: number;
}

interface MsiTemplate {
  horizontal: RadiationPoint[];
  vertical: RadiationPoint[];
}

function parseMsiTemplate(content: string): MsiTemplate {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let horizontal: RadiationPoint[] | undefined;
  let vertical: RadiationPoint[] | undefined;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === undefined) {
      continue;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("HORIZONTAL")) {
      const count = Number(trimmed.split(/\s+/)[1]);
      horizontal = readPoints(lines, i + 1, count);
      i += count;
    } else if (trimmed.startsWith("VERTICAL")) {
      const count = Number(trimmed.split(/\s+/)[1]);
      vertical = readPoints(lines, i + 1, count);
      i += count;
    }
  }
  if (!horizontal || !vertical) {
    throw new Error("MSI template missing HORIZONTAL or VERTICAL section");
  }
  return { horizontal, vertical };
}

function readPoints(
  lines: string[],
  start: number,
  count: number,
): RadiationPoint[] {
  const out: RadiationPoint[] = [];
  for (let i = 0; i < count; i++) {
    const line = lines[start + i];
    if (line === undefined) {
      throw new Error(`MSI template truncated at line ${String(start + i)}`);
    }
    const parts = line.trim().split(/\s+/);
    out.push({ angle: Number(parts[0]), attenuation: Number(parts[1]) });
  }
  return out;
}

const seedMsiDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "seed-msi",
);

function loadTemplate(fileName: string): MsiTemplate {
  // Read as latin1 so non-ASCII bytes in headers (e.g. en-dashes) don't
  // trip up UTF-8 decoding — we only care about the numeric sections.
  const content = readFileSync(join(seedMsiDir, fileName), "latin1");
  return parseMsiTemplate(content);
}

const templateHighGainPanel = loadTemplate("airspan-b5.msi");
const templateSector = loadTemplate("airspan-n5-45x2.msi");
const templateOmni = loadTemplate("airspan-n5-360.msi");

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function measureHpbw(points: RadiationPoint[]): number {
  // Find the first angle walking out from 0° where attenuation >= 3 dB.
  // Returns the full HPBW (2× that angle). Used to rescale templates to
  // match a target model's beamwidth.
  for (let a = 1; a < 180; a++) {
    const p = points[a];
    if (p && p.attenuation >= 3) {
      return 2 * a;
    }
  }
  return 360;
}

const templateHpbwH = {
  highGain: measureHpbw(templateHighGainPanel.horizontal),
  sector: measureHpbw(templateSector.horizontal),
  omni: measureHpbw(templateOmni.horizontal),
};

function pickTemplate(model: {
  antennaType: string;
  maxGainDbi: number | null;
}): { template: MsiTemplate; intrinsicHpbw: number } {
  if (model.antennaType === "Omni") {
    return { template: templateOmni, intrinsicHpbw: templateHpbwH.omni };
  }
  if ((model.maxGainDbi ?? 0) >= 22) {
    return {
      template: templateHighGainPanel,
      intrinsicHpbw: templateHpbwH.highGain,
    };
  }
  return { template: templateSector, intrinsicHpbw: templateHpbwH.sector };
}

function scaleAttenuation(
  points: RadiationPoint[],
  factor: number,
): RadiationPoint[] {
  return points.map((p) => ({
    angle: p.angle,
    attenuation: round1(p.attenuation * factor),
  }));
}

function rotate(points: RadiationPoint[], shiftDeg: number): RadiationPoint[] {
  const n = points.length;
  const shift = ((Math.round(shiftDeg) % n) + n) % n;
  return Array.from({ length: n }, (_, angle) => {
    const src = (angle - shift + n) % n;
    const p = points[src];
    return { angle, attenuation: p ? p.attenuation : 0 };
  });
}

function envelope(
  points: RadiationPoint[],
  windowDeg: number,
): RadiationPoint[] {
  // Sliding-window minimum attenuation (= maximum gain). Simulates an
  // ENV/ADI composite where the worst-case direction is taken across a
  // range of tilts.
  const n = points.length;
  return Array.from({ length: n }, (_, angle) => {
    let min = Infinity;
    for (let t = -windowDeg; t <= windowDeg; t++) {
      const src = ((angle + t) % n + n) % n;
      const p = points[src];
      if (p && p.attenuation < min) {
        min = p.attenuation;
      }
    }
    return { angle, attenuation: round1(min) };
  });
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function addRipple(
  points: RadiationPoint[],
  patternName: string,
  axis: "h" | "v",
): RadiationPoint[] {
  // Deterministic per-pattern ripple so every pattern has a unique sidelobe
  // fingerprint. Two components:
  //   - baseRipple: small (0..0.8 dB), non-negative, applied everywhere.
  //     Uses Math.abs so it only ever ADDS attenuation — keeps the peak at
  //     0 dB so the main beam stays anchored to 0°.
  //   - sidelobeRipple: larger (±~4 dB), applied only where att >= 6 dB,
  //     giving visible sidelobe variation without touching the main lobe.
  // Frequency, phase, and amplitude all derive from a hash of the pattern
  // name + axis, so each pattern/axis combo is reproducibly different.
  const seed = hashSeed(patternName + axis);
  const freq1 = 2 + (seed & 7);
  const freq2 = 3 + ((seed >>> 4) & 5);
  const phase1 = (((seed >>> 8) & 0xff) / 256) * 2 * Math.PI;
  const phase2 = (((seed >>> 16) & 0xff) / 256) * 2 * Math.PI;
  const amp1 = 1.5 + (((seed >>> 24) & 0xff) / 256) * 2.5;
  const amp2 = 0.8 + (((seed >>> 12) & 0xff) / 256) * 1.5;
  return points.map((p) => {
    const rad = (p.angle * Math.PI) / 180;
    const baseRipple =
      Math.abs(
        Math.sin(rad * freq1 + phase1) + Math.cos(rad * freq2 + phase2),
      ) * 0.4;
    const sidelobeRipple =
      p.attenuation >= 6
        ? Math.sin(rad * freq1 + phase1) * amp1 +
          Math.cos(rad * freq2 + phase2) * amp2
        : 0;
    const attenuation = Math.max(
      p.attenuation,
      p.attenuation + baseRipple + sidelobeRipple,
    );
    return { angle: p.angle, attenuation: round1(attenuation) };
  });
}

function buildPatternRow(
  seed: PatternSeed,
  model: {
    id: string;
    modelName: string;
    maxGainDbi: number | null;
    antennaType: string;
    beamwidthHorizontal: number | null;
    beamwidthVertical: number | null;
  },
): NewAntennaPattern {
  const { template, intrinsicHpbw } = pickTemplate(model);

  // Scale attenuation dB so the template's main lobe roughly matches the
  // model's declared horizontal HPBW. Wider model → smaller scale factor
  // (less attenuation at a given angle); narrower model → sharper lobe.
  // Clamped to [0.7, 1.6] so extreme HPBW values don't flatten the back
  // lobe into near-omni shapes.
  const modelHpbw = model.beamwidthHorizontal ?? intrinsicHpbw;
  const rawScale =
    model.antennaType === "Omni" ? 1 : intrinsicHpbw / Math.max(modelHpbw, 1);
  const hScale = Math.max(0.7, Math.min(1.6, rawScale));

  let horizontal = scaleAttenuation(template.horizontal, hScale);
  let vertical = scaleAttenuation(template.vertical, hScale);

  // Rotate the vertical pattern by the electrical tilt so Basic/ENV/ADI
  // patterns of the same model at different tilts look different.
  const tiltDeg = Number(seed.electricTilt);
  if (!Number.isNaN(tiltDeg) && tiltDeg !== 0) {
    vertical = rotate(vertical, tiltDeg);
  }

  // ENV/ADI are composite envelopes — fatten the main lobe by taking a
  // sliding-window minimum over a small tilt range. ADI uses a slightly
  // different window so Basic/ENV/ADI are visually distinct.
  if (seed.diagramType === "ENV") {
    horizontal = envelope(horizontal, 6);
    vertical = envelope(vertical, 4);
  } else if (seed.diagramType === "ADI") {
    horizontal = envelope(horizontal, 3);
    vertical = envelope(vertical, 8);
  }

  // Final per-pattern ripple so every pattern has a unique sidelobe
  // fingerprint even when two models land on the same template + scale.
  horizontal = addRipple(horizontal, seed.patternName, "h");
  vertical = addRipple(vertical, seed.patternName, "v");

  return {
    patternName: seed.patternName,
    diagramType: seed.diagramType,
    antennaModel: model.modelName,
    modelDetailId: model.id,
    bandMHz: seed.bandMHz,
    frequencyMHz: seed.frequencyMHz,
    gainDbi: model.maxGainDbi ?? 0,
    electricTiltExtracted: `${seed.electricTilt}°`,
    electricTiltCalc: seed.electricTilt,
    patternCreator: "Manufacturer",
    originalFileName: `${seed.patternName}.msi`,
    channelType: "Main",
    version: "1.0",
    comments: "Seeded demo data",
    horizontalPattern: horizontal,
    verticalPattern: vertical,
  };
}

async function seed() {
  console.log("Wiping existing data (patterns → deployments → sites → models)...");
  await db.delete(antennaPatterns);
  await db.delete(siteDeployments);
  await db.delete(sites);
  await db.delete(antennaModelDetails);

  console.log(`Inserting ${String(models.length)} antenna models...`);
  const insertedModels = await db
    .insert(antennaModelDetails)
    .values(models)
    .returning();
  const modelByName = new Map(insertedModels.map((m) => [m.modelName, m]));

  console.log(`Inserting ${String(siteRecords.length)} sites...`);
  const insertedSites = await db.insert(sites).values(siteRecords).returning();

  const referencedModelNames = [
    ...new Set(Object.values(deploymentMap).flat()),
  ];
  const missingModels = referencedModelNames.filter(
    (name) => !modelByName.has(name),
  );
  if (missingModels.length > 0) {
    throw new Error(
      `Deployment map references unknown models: ${missingModels.join(", ")}`,
    );
  }

  const deploymentRows: { siteId: string; modelDetailId: string }[] = [];
  for (const site of insertedSites) {
    const modelNames = deploymentMap[site.name] ?? [];
    for (const modelName of modelNames) {
      const model = modelByName.get(modelName);
      if (model) {
        deploymentRows.push({ siteId: site.id, modelDetailId: model.id });
      }
    }
  }
  await db.insert(siteDeployments).values(deploymentRows);
  console.log(`Inserted ${String(deploymentRows.length)} site deployments.`);

  const patternRows = patternRecords.map((seed) => {
    const model = modelByName.get(seed.modelName);
    if (!model) {
      throw new Error(
        `Pattern "${seed.patternName}" references unknown model "${seed.modelName}"`,
      );
    }
    return buildPatternRow(seed, model);
  });
  const insertedPatterns = await db
    .insert(antennaPatterns)
    .values(patternRows)
    .returning({ id: antennaPatterns.id, patternName: antennaPatterns.patternName });
  console.log(`Inserted ${String(insertedPatterns.length)} antenna patterns.`);

  const linked = await db
    .select({ id: antennaPatterns.id })
    .from(antennaPatterns)
    .where(
      inArray(
        antennaPatterns.modelDetailId,
        insertedModels.map((m) => m.id),
      ),
    );
  console.log(
    `Verification: ${String(linked.length)} / ${String(insertedPatterns.length)} patterns link to a model.`,
  );

  process.exit(0);
}

seed().catch((err: unknown) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
