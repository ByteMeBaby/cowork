import { parseMsiAttachment, serializeAttachments } from "../file-upload";
import type { MsiAttachment } from "../file-upload";

function buildMsiContent({
  name = "Test Antenna",
  make = "TestCo",
  frequency = "1900 MHz",
  gain = "17.5 dBi",
  tilt = "2",
  comment = "test pattern",
  horizontal = 360,
  vertical = 360,
}: Partial<{
  name: string;
  make: string;
  frequency: string;
  gain: string;
  tilt: string;
  comment: string;
  horizontal: number;
  vertical: number;
}>): string {
  const lines = [
    `NAME ${name}`,
    `MAKE ${make}`,
    `FREQUENCY ${frequency}`,
    `GAIN ${gain}`,
    `TILT ${tilt}`,
    `COMMENT ${comment}`,
    `HORIZONTAL ${String(horizontal)}`,
  ];
  for (let i = 0; i < horizontal; i++) {
    lines.push(`${String(i)} ${(i / 10).toFixed(2)}`);
  }
  lines.push(`VERTICAL ${String(vertical)}`);
  for (let i = 0; i < vertical; i++) {
    lines.push(`${String(i)} ${(i / 20).toFixed(2)}`);
  }
  return lines.join("\r\n") + "\r\n";
}

function makeAttachment(overrides: Partial<MsiAttachment> = {}): MsiAttachment {
  return {
    id: "att-1",
    fileName: "test.msi",
    parsed: {
      name: "Test Antenna",
      make: "TestCo",
      frequency: "1900 MHz",
      gain: 17.5,
      gainUnit: "dBi",
      tilt: "2",
      comment: "test pattern",
      horizontalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i / 10,
      })),
      verticalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i / 20,
      })),
    },
    ...overrides,
  };
}

describe("parseMsiAttachment", () => {
  it("parses a valid MSI file into an attachment", async () => {
    const file = new File([buildMsiContent({})], "kathrein.msi", {
      type: "application/octet-stream",
    });

    const attachment = await parseMsiAttachment(file);

    expect(attachment.fileName).toBe("kathrein.msi");
    expect(attachment.parsed.name).toBe("Test Antenna");
    expect(attachment.parsed.make).toBe("TestCo");
    expect(attachment.parsed.gain).toBe(17.5);
    expect(attachment.parsed.horizontalPattern).toHaveLength(360);
    expect(attachment.parsed.verticalPattern).toHaveLength(360);
    expect(attachment.id).toMatch(/.+/);
  });

  it("rejects files missing radiation data", async () => {
    const content = "NAME Foo\r\nMAKE Bar\r\n";
    const file = new File([content], "broken.msi");

    await expect(parseMsiAttachment(file)).rejects.toThrow(
      /HORIZONTAL/,
    );
  });
});

describe("serializeAttachments", () => {
  it("returns an empty string for no attachments", () => {
    expect(serializeAttachments([])).toBe("");
  });

  it("includes file name and parsed headers", () => {
    const out = serializeAttachments([makeAttachment()]);

    expect(out).toContain('<msi_file name="test.msi">');
    expect(out).toContain("NAME: Test Antenna");
    expect(out).toContain("MAKE: TestCo");
    expect(out).toContain("FREQUENCY: 1900 MHz");
    expect(out).toContain("GAIN: 17.5 dBi");
    expect(out).toContain("TILT: 2");
    expect(out).toContain("COMMENT: test pattern");
    expect(out).toContain("</msi_file>");
  });

  it("samples horizontal and vertical patterns every 10 degrees", () => {
    const out = serializeAttachments([makeAttachment()]);

    expect(out).toContain("HORIZONTAL pattern (360 points");
    expect(out).toContain("VERTICAL pattern (360 points");
    expect(out).toContain("0:0.0");
    expect(out).toContain("10:1.0");
    expect(out).toContain("350:35.0");
    expect(out).not.toContain("11:1.1");
  });

  it("joins multiple attachments with blank lines", () => {
    const a = makeAttachment({ id: "a", fileName: "a.msi" });
    const b = makeAttachment({ id: "b", fileName: "b.msi" });

    const out = serializeAttachments([a, b]);

    expect(out).toContain('<msi_file name="a.msi">');
    expect(out).toContain('<msi_file name="b.msi">');
    expect(out.split("</msi_file>")).toHaveLength(3);
  });
});
