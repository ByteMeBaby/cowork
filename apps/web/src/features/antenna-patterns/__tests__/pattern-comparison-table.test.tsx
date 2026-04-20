import { render, screen, within } from "~/test/render";
import { PatternComparisonTable } from "../components/pattern-comparison-table";
import type { AntennaPattern } from "../types";

const baseline: AntennaPattern = {
  id: "1",
  hidden: false,
  creationDate: "2024-03-15",
  patternName: "K742215",
  diagramType: "ENV",
  antennaModel: "Kathrein 80010541",
  bandMHz: "2100",
  frequencyMHz: "2140",
  gainDbi: 17.5,
  electricTiltExtracted: "6",
  electricTiltCalc: "6.2",
  patternCreator: "Acme Labs",
  originalFileName: "k742215.msi",
  channelType: "Tx",
  version: "v3",
  comments: "Some comment",
  horizontalPattern: undefined,
  verticalPattern: undefined,
};

describe("PatternComparisonTable", () => {
  describe("layout", () => {
    it("renders both pattern names as column headers", () => {
      const a = { ...baseline, id: "a", patternName: "Alpha" };
      const b = { ...baseline, id: "b", patternName: "Beta" };
      render(<PatternComparisonTable patterns={[a, b]} />);
      const headers = screen.getAllByRole("columnheader");
      const headerTexts = headers.map((h) => h.textContent);
      expect(headerTexts).toContain("Alpha");
      expect(headerTexts).toContain("Beta");
    });

    it("renders all 15 row labels", () => {
      const a = { ...baseline, id: "a", patternName: "Alpha" };
      const b = { ...baseline, id: "b", patternName: "Beta" };
      render(<PatternComparisonTable patterns={[a, b]} />);
      [
        "Pattern name",
        "Diagram type",
        "Antenna model",
        "Band MHz",
        "Frequency MHz",
        "Gain dBi",
        "Electric tilt (extracted)",
        "Electric tilt (calc)",
        "Pattern creator",
        "Original file name",
        "Channel type",
        "Version",
        "Comments",
        "Hidden",
        "Creation date",
      ].forEach((label) => {
        expect(screen.getByRole("rowheader", { name: label })).toBeInTheDocument();
      });
    });
  });

  describe("diff highlighting", () => {
    it("does not show a differs marker when both patterns are identical", () => {
      const a = { ...baseline, id: "a", patternName: "Same" };
      const b = { ...baseline, id: "b", patternName: "Same" };
      render(<PatternComparisonTable patterns={[a, b]} />);
      expect(screen.queryAllByLabelText("differs")).toHaveLength(0);
    });

    it("shows a differs marker on differing rows", () => {
      const a = { ...baseline, id: "a", patternName: "Alpha", gainDbi: 17.5 };
      const b = { ...baseline, id: "b", patternName: "Beta", gainDbi: 18.2 };
      render(<PatternComparisonTable patterns={[a, b]} />);
      // patternName differs + gainDbi differs => 2 markers
      expect(screen.getAllByLabelText("differs").length).toBeGreaterThanOrEqual(
        2,
      );
    });

    it("treats numeric values that differ at the displayed precision as differing", () => {
      const a = { ...baseline, id: "a", patternName: "Same", gainDbi: 15.5 };
      const b = { ...baseline, id: "b", patternName: "Same", gainDbi: 15.51 };
      render(<PatternComparisonTable patterns={[a, b]} />);
      // 15.50 vs 15.51 are different at 2dp display precision
      expect(screen.getAllByLabelText("differs").length).toBeGreaterThanOrEqual(
        1,
      );
    });

    it("treats numeric values that match at the displayed precision as equal", () => {
      const a = { ...baseline, id: "a", patternName: "Same", gainDbi: 15.5 };
      const b = { ...baseline, id: "b", patternName: "Same", gainDbi: 15.504 };
      render(<PatternComparisonTable patterns={[a, b]} />);
      // 15.50 vs 15.50 (rounded) — no diff
      expect(screen.queryAllByLabelText("differs")).toHaveLength(0);
    });
  });

  describe("diagram-type emphasis", () => {
    it("does not show a warning when diagram types match", () => {
      const a = { ...baseline, id: "a", patternName: "Same", diagramType: "ENV" as const };
      const b = { ...baseline, id: "b", patternName: "Same", diagramType: "ENV" as const };
      render(<PatternComparisonTable patterns={[a, b]} />);
      expect(
        screen.queryByText(/different diagram types/i),
      ).not.toBeInTheDocument();
    });

    it("shows a prominent warning when diagram types differ", () => {
      const a = { ...baseline, id: "a", patternName: "Same", diagramType: "ENV" as const };
      const b = { ...baseline, id: "b", patternName: "Same", diagramType: "Basic" as const };
      render(<PatternComparisonTable patterns={[a, b]} />);
      expect(
        screen.getByText(/different diagram types/i),
      ).toBeInTheDocument();
    });

    it("renders both diagram type chips when types differ", () => {
      const a = { ...baseline, id: "a", patternName: "Same", diagramType: "ENV" as const };
      const b = { ...baseline, id: "b", patternName: "Same", diagramType: "Basic" as const };
      const { container } = render(
        <PatternComparisonTable patterns={[a, b]} />,
      );
      // Both chip labels appear in the diagram-type row
      const diagramRow = within(container)
        .getByRole("rowheader", { name: "Diagram type" })
        .closest("tr");
      expect(diagramRow).not.toBeNull();
      expect(within(diagramRow as HTMLElement).getByText("ENV")).toBeInTheDocument();
      expect(
        within(diagramRow as HTMLElement).getByText("Basic"),
      ).toBeInTheDocument();
    });
  });
});
