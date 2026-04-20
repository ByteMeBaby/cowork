import { render, screen, userEvent } from "~/test/render";
import { MsiUploadButton } from "../components/msi-upload-button";
import type { AntennaPattern } from "../types";

function buildRadiationLines(count: number): string {
  return Array.from(
    { length: count },
    (_, i) => `${String(i)} ${(i * 0.1).toFixed(2)}`,
  ).join("\n");
}

const VALID_MSI_CONTENT = [
  "NAME Test Antenna",
  "MAKE TestMake",
  "FREQUENCY 5.15–5.87 GHz",
  "GAIN 25 dBi",
  "TILT 2",
  "COMMENT ",
  "HORIZONTAL 360",
  buildRadiationLines(360),
  "VERTICAL 360",
  buildRadiationLines(360),
].join("\n");

function createMsiFile(
  name: string,
  content: string = VALID_MSI_CONTENT,
): File {
  return new File([content], name, { type: "text/plain" });
}

describe("MsiUploadButton", () => {
  it("renders an import button", () => {
    render(<MsiUploadButton onUpload={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /import msi/i }),
    ).toBeInTheDocument();
  });

  it("renders a hidden file input accepting .msi files", () => {
    const { container } = render(<MsiUploadButton onUpload={vi.fn()} />);
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input).toBeInTheDocument();
    expect(input.accept).toBe(".msi");
    expect(input).not.toBeVisible();
  });

  it("allows multiple file selection", () => {
    const { container } = render(<MsiUploadButton onUpload={vi.fn()} />);
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input.multiple).toBe(true);
  });

  it("calls onUpload with parsed patterns when a file is selected", async () => {
    const handleUpload = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<MsiUploadButton onUpload={handleUpload} />);

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = createMsiFile("test.msi");

    await user.upload(input, file);

    expect(handleUpload).toHaveBeenCalledOnce();
    const patterns: AntennaPattern[] = handleUpload.mock.calls[0]![0];
    expect(patterns).toHaveLength(1);
    expect(patterns[0]!.patternName).toBe("Test Antenna");
    expect(patterns[0]!.originalFileName).toBe("test.msi");
    expect(patterns[0]!.gainDbi).toBe(25);
  });

  it("handles multiple file upload", async () => {
    const handleUpload = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<MsiUploadButton onUpload={handleUpload} />);

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file1 = createMsiFile("antenna1.msi");
    const file2 = createMsiFile("antenna2.msi");

    await user.upload(input, [file1, file2]);

    expect(handleUpload).toHaveBeenCalledOnce();
    const patterns: AntennaPattern[] = handleUpload.mock.calls[0]![0];
    expect(patterns).toHaveLength(2);
    expect(patterns[0]!.originalFileName).toBe("antenna1.msi");
    expect(patterns[1]!.originalFileName).toBe("antenna2.msi");
  });

  it("skips files that fail to parse", async () => {
    const handleUpload = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<MsiUploadButton onUpload={handleUpload} />);

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const validFile = createMsiFile("valid.msi");
    const invalidFile = createMsiFile("invalid.msi", "not a valid msi file");

    await user.upload(input, [validFile, invalidFile]);

    expect(handleUpload).toHaveBeenCalledOnce();
    const patterns: AntennaPattern[] = handleUpload.mock.calls[0]![0];
    expect(patterns).toHaveLength(1);
    expect(patterns[0]!.originalFileName).toBe("valid.msi");
  });

  it("does not call onUpload when all files fail to parse", async () => {
    const handleUpload = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<MsiUploadButton onUpload={handleUpload} />);

    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const invalidFile = createMsiFile("bad.msi", "garbage content");

    await user.upload(input, invalidFile);

    expect(handleUpload).not.toHaveBeenCalled();
  });
});
