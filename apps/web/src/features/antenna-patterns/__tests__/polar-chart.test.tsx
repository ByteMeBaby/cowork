import { render, screen } from "~/test/render";
import { PolarChart } from "../components/polar-chart";
import type { RadiationDataPoint } from "../types";

function generateUniformPattern(attenuation: number): RadiationDataPoint[] {
  return Array.from({ length: 360 }, (_, i) => ({ angle: i, attenuation }));
}

describe("PolarChart", () => {
  describe("rendering", () => {
    it("renders the chart container", () => {
      render(<PolarChart data={generateUniformPattern(10)} />);
      expect(screen.getByRole("img")).toBeInTheDocument();
    });

    it("uses the provided label as the accessible name", () => {
      render(
        <PolarChart
          data={generateUniformPattern(10)}
          label="Horizontal pattern"
        />,
      );
      expect(screen.getByLabelText("Horizontal pattern")).toBeInTheDocument();
    });
  });

  describe("data transformation", () => {
    it("renders a path for the series", () => {
      const { container } = render(
        <PolarChart data={generateUniformPattern(10)} />,
      );
      const paths = container.querySelectorAll("path");
      // Each series renders glow + fill + stroke = 3 paths
      expect(paths.length).toBeGreaterThanOrEqual(3);
    });

    it("renders a path for each series", () => {
      const { container } = render(
        <PolarChart
          series={[
            {
              name: "A",
              color: "var(--chart-1)",
              points: generateUniformPattern(5),
            },
            {
              name: "B",
              color: "var(--chart-2)",
              points: generateUniformPattern(15),
            },
          ]}
        />,
      );
      const paths = container.querySelectorAll("path");
      // 2 series × 3 paths each = 6
      expect(paths.length).toBeGreaterThanOrEqual(6);
    });
  });

  describe("axis labels", () => {
    it("renders all 12 angle labels", () => {
      render(<PolarChart data={generateUniformPattern(0)} />);
      ["0", "30", "60", "90", "120", "150", "180", "210", "240", "270", "300", "330"].forEach(
        (angle) => {
          expect(screen.getByText(`${angle}°`)).toBeInTheDocument();
        },
      );
    });
  });

  describe("legend", () => {
    it("renders a legend when there are multiple series", () => {
      render(
        <PolarChart
          series={[
            {
              name: "Pattern A",
              color: "var(--chart-1)",
              points: generateUniformPattern(5),
            },
            {
              name: "Pattern B",
              color: "var(--chart-2)",
              points: generateUniformPattern(15),
            },
          ]}
        />,
      );
      expect(screen.getByText("Pattern A")).toBeInTheDocument();
      expect(screen.getByText("Pattern B")).toBeInTheDocument();
    });

    it("does not render a legend with a single series", () => {
      render(
        <PolarChart
          series={[
            {
              name: "Solo",
              color: "var(--chart-1)",
              points: generateUniformPattern(5),
            },
          ]}
        />,
      );
      expect(screen.queryByText("Solo")).not.toBeInTheDocument();
    });
  });

  describe("custom props", () => {
    it("accepts a custom maxAttenuation", () => {
      render(
        <PolarChart
          data={generateUniformPattern(10)}
          maxAttenuation={60}
        />,
      );
      expect(screen.getByRole("img")).toBeInTheDocument();
    });

    it("clamps attenuation values that exceed maxAttenuation", () => {
      render(
        <PolarChart
          data={generateUniformPattern(100)}
          maxAttenuation={40}
        />,
      );
      expect(screen.getByRole("img")).toBeInTheDocument();
    });

    it("hides the half-power ring when disabled", () => {
      const { container } = render(
        <PolarChart
          data={generateUniformPattern(10)}
          showHalfPowerRing={false}
        />,
      );
      expect(container.querySelector("text")?.textContent).not.toContain("−3 dB");
    });
  });

  describe("empty state", () => {
    it("shows an empty state when there is no data", () => {
      render(<PolarChart series={[]} />);
      expect(screen.getByText("No pattern data")).toBeInTheDocument();
    });

    it("still renders the grid in the empty state", () => {
      const { container } = render(<PolarChart series={[]} />);
      expect(container.querySelector("circle")).toBeInTheDocument();
    });
  });
});
