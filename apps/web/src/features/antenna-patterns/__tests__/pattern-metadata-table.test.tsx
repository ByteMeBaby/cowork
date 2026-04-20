import { render, screen, within } from "~/test/render";
import { PatternMetadataTable } from "../components/pattern-metadata-table";
import type { AntennaPattern } from "../types";

const fullPattern: AntennaPattern = {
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

describe("PatternMetadataTable", () => {
  it("renders the pattern name", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
    expect(screen.getByText("K742215")).toBeInTheDocument();
  });

  it("renders all 15 metadata field labels", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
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
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it("formats gainDbi to two decimals", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
    expect(screen.getByText("17.50")).toBeInTheDocument();
  });

  it("formats creationDate as dd/mm/yyyy", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
    expect(screen.getByText("15/03/2024")).toBeInTheDocument();
  });

  it("renders 'No' for hidden=false", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
    expect(screen.getByText("No")).toBeInTheDocument();
  });

  it("renders 'Yes' for hidden=true", () => {
    render(<PatternMetadataTable pattern={{ ...fullPattern, hidden: true }} />);
    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  it("renders the diagram type as a colored chip with the type label", () => {
    render(<PatternMetadataTable pattern={fullPattern} />);
    // The chip text matches the type value (case sensitive)
    expect(screen.getByText("ENV")).toBeInTheDocument();
  });

  it("renders fields in spec order", () => {
    const { container } = render(<PatternMetadataTable pattern={fullPattern} />);
    const labels = Array.from(container.querySelectorAll("dt")).map(
      (el) => el.textContent,
    );
    expect(labels).toEqual([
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
    ]);
  });

  it("renders an em-dash placeholder for empty string fields", () => {
    const sparse: AntennaPattern = {
      ...fullPattern,
      antennaModel: "",
      bandMHz: "",
      comments: "",
    };
    const { container } = render(<PatternMetadataTable pattern={sparse} />);
    // Multiple empty rows should render the em-dash placeholder
    const placeholders = within(container).getAllByText("—");
    expect(placeholders.length).toBeGreaterThanOrEqual(3);
  });
});
