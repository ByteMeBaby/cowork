import { render, screen } from "~/test/render";
import { PatternDialog } from "../components/pattern-dialog";
import type { AntennaPattern, RadiationDataPoint } from "../types";

function generatePattern(): RadiationDataPoint[] {
  return Array.from({ length: 360 }, (_, i) => ({
    angle: i,
    attenuation: i * 0.1,
  }));
}

const patternWithBoth: AntennaPattern = {
  id: "1",
  hidden: false,
  creationDate: "2024-03-15",
  patternName: "Test Antenna",
  diagramType: "ADI",
  antennaModel: "Model X",
  bandMHz: "900",
  frequencyMHz: "935",
  gainDbi: 15.5,
  electricTiltExtracted: "2",
  electricTiltCalc: "1.8",
  patternCreator: "Test",
  originalFileName: "test.msi",
  channelType: "BCCH",
  version: "1.0",
  comments: "",
  horizontalPattern: generatePattern(),
  verticalPattern: generatePattern(),
};

const patternWithNone: AntennaPattern = {
  ...patternWithBoth,
  horizontalPattern: undefined,
  verticalPattern: undefined,
};

describe("PatternDialog", () => {
  it("renders the dialog with the antenna pattern name as title", () => {
    render(
      <PatternDialog pattern={patternWithBoth} open onOpenChange={vi.fn()} />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Test Antenna" }),
    ).toBeInTheDocument();
  });

  it("does not render when open is false", () => {
    render(
      <PatternDialog
        pattern={patternWithBoth}
        open={false}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders both horizontal and vertical charts side by side when both patterns exist", () => {
    render(
      <PatternDialog pattern={patternWithBoth} open onOpenChange={vi.fn()} />,
    );
    expect(
      screen.getByLabelText("Horizontal radiation pattern"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Vertical radiation pattern"),
    ).toBeInTheDocument();
  });

  it("shows the horizontal chart at all times when present", () => {
    render(
      <PatternDialog pattern={patternWithBoth} open onOpenChange={vi.fn()} />,
    );
    expect(
      screen.getByLabelText("Horizontal radiation pattern"),
    ).toBeInTheDocument();
  });

  it("shows the vertical chart at all times when present", () => {
    render(
      <PatternDialog pattern={patternWithBoth} open onOpenChange={vi.fn()} />,
    );
    expect(
      screen.getByLabelText("Vertical radiation pattern"),
    ).toBeInTheDocument();
  });

  it("shows a message when no pattern data is available", () => {
    render(
      <PatternDialog pattern={patternWithNone} open onOpenChange={vi.fn()} />,
    );
    expect(screen.getByText(/no radiation pattern data/i)).toBeInTheDocument();
  });

  it("shows antenna metadata", () => {
    render(
      <PatternDialog pattern={patternWithBoth} open onOpenChange={vi.fn()} />,
    );
    expect(screen.getByText("Model X")).toBeInTheDocument();
    expect(screen.getByText("15.50 dBi")).toBeInTheDocument();
  });

  it("does not render when pattern is null", () => {
    render(<PatternDialog pattern={null} open onOpenChange={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
