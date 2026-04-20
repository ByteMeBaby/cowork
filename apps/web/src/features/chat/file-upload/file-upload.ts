import { parseMsiFile } from "~/features/antenna-patterns/msi-parser";
import type { MsiParseResult, RadiationDataPoint } from "~/features/antenna-patterns/types";

export interface MsiAttachment {
  id: string;
  fileName: string;
  parsed: MsiParseResult;
}

export async function parseMsiAttachment(file: File): Promise<MsiAttachment> {
  const content = await file.text();
  const parsed = parseMsiFile(content);
  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    parsed,
  };
}

const SAMPLE_STEP_DEGREES = 10;

function samplePattern(points: RadiationDataPoint[]): string {
  const samples: string[] = [];
  for (const point of points) {
    if (point.angle % SAMPLE_STEP_DEGREES === 0) {
      samples.push(`${String(point.angle)}:${point.attenuation.toFixed(1)}`);
    }
  }
  return samples.join(" ");
}

function serializeOne(attachment: MsiAttachment): string {
  const { parsed, fileName } = attachment;
  const lines = [
    `<msi_file name="${fileName}">`,
    `NAME: ${parsed.name}`,
    `MAKE: ${parsed.make}`,
    `FREQUENCY: ${parsed.frequency}`,
    `GAIN: ${String(parsed.gain)} ${parsed.gainUnit}`,
    `TILT: ${parsed.tilt}`,
    `COMMENT: ${parsed.comment}`,
    `HORIZONTAL pattern (${String(parsed.horizontalPattern.length)} points, sampled every ${String(SAMPLE_STEP_DEGREES)}°, attenuation in dB):`,
    samplePattern(parsed.horizontalPattern),
    `VERTICAL pattern (${String(parsed.verticalPattern.length)} points, sampled every ${String(SAMPLE_STEP_DEGREES)}°, attenuation in dB):`,
    samplePattern(parsed.verticalPattern),
    `</msi_file>`,
  ];
  return lines.join("\n");
}

export function serializeAttachments(attachments: MsiAttachment[]): string {
  if (attachments.length === 0) {
    return "";
  }
  return attachments.map(serializeOne).join("\n\n");
}
