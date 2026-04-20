import { render, screen, userEvent } from "~/test/render";
import { ComparisonDialog } from "../components/comparison-dialog";
import type { AntennaPattern, RadiationDataPoint } from "../types";

function generatePattern(): RadiationDataPoint[] {
  return Array.from({ length: 360 }, (_, i) => ({
    angle: i,
    attenuation: i * 0.1,
  }));
}

const basePattern: AntennaPattern = {
  id: "1",
  hidden: false,
  creationDate: "2024-03-15",
  patternName: "Pattern Alpha",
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

const patternA: AntennaPattern = {
  ...basePattern,
  id: "1",
  patternName: "Pattern Alpha",
};

const patternB: AntennaPattern = {
  ...basePattern,
  id: "2",
  patternName: "Pattern Beta",
};

const patternNoData: AntennaPattern = {
  ...basePattern,
  id: "3",
  patternName: "Pattern Empty",
  horizontalPattern: undefined,
  verticalPattern: undefined,
};

describe("ComparisonDialog", () => {
  it("renders the dialog with a 'Pattern Comparison' title and selection count", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Pattern Comparison/ }),
    ).toBeInTheDocument();
  });

  it("shows both pattern names in the description", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getAllByText("Pattern Alpha").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pattern Beta").length).toBeGreaterThan(0);
  });

  describe("visibility toggles", () => {
    it("renders a visibility switch per pattern", () => {
      render(
        <ComparisonDialog
          patterns={[patternA, patternB]}
          open
          onOpenChange={vi.fn()}
        />,
      );
      expect(
        screen.getByRole("switch", { name: /hide pattern alpha/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("switch", { name: /hide pattern beta/i }),
      ).toBeInTheDocument();
    });

    it("toggles a pattern off when its switch is clicked", async () => {
      const user = userEvent.setup();
      render(
        <ComparisonDialog
          patterns={[patternA, patternB]}
          open
          onOpenChange={vi.fn()}
        />,
      );
      const toggle = screen.getByRole("switch", {
        name: /hide pattern alpha/i,
      });
      expect(toggle).toHaveAttribute("aria-checked", "true");
      await user.click(toggle);
      expect(
        screen.getByRole("switch", { name: /show pattern alpha/i }),
      ).toHaveAttribute("aria-checked", "false");
    });
  });

  describe("multi-pattern (3-4 patterns)", () => {
    it("accepts 4 patterns and renders 4 visibility switches", () => {
      const patternC: AntennaPattern = {
        ...basePattern,
        id: "3",
        patternName: "Pattern Gamma",
      };
      const patternD: AntennaPattern = {
        ...basePattern,
        id: "4",
        patternName: "Pattern Delta",
      };
      render(
        <ComparisonDialog
          patterns={[patternA, patternB, patternC, patternD]}
          open
          onOpenChange={vi.fn()}
        />,
      );
      expect(screen.getAllByRole("switch")).toHaveLength(4);
    });
  });

  it("does not render when open is false", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open={false}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders both horizontal and vertical comparison charts side by side", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Horizontal pattern comparison"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Vertical pattern comparison"),
    ).toBeInTheDocument();
  });

  it("shows the horizontal comparison chart at all times when both patterns have horizontal data", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Horizontal pattern comparison"),
    ).toBeInTheDocument();
  });

  it("shows the vertical comparison chart at all times when both patterns have vertical data", () => {
    render(
      <ComparisonDialog
        patterns={[patternA, patternB]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Vertical pattern comparison"),
    ).toBeInTheDocument();
  });

  it("shows 'no comparable data' when neither pattern has data", () => {
    render(
      <ComparisonDialog
        patterns={[patternNoData, patternNoData]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByText(/no comparable radiation pattern data/i),
    ).toBeInTheDocument();
  });

  it("shows the horizontal chart and a placeholder for vertical when only horizontal data is available", () => {
    const horizontalOnly: AntennaPattern = {
      ...basePattern,
      verticalPattern: undefined,
    };
    render(
      <ComparisonDialog
        patterns={[horizontalOnly, horizontalOnly]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Horizontal pattern comparison"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Vertical pattern comparison (no data)"),
    ).toBeInTheDocument();
  });
});
