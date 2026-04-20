import { useState } from "react";
import { render, screen, within, waitFor, userEvent } from "~/test/render";
import { AntennaPatternTable } from "../components/antenna-pattern-table";
import type { AntennaPattern } from "../types";

const testPatterns: AntennaPattern[] = [
  {
    id: "1",
    hidden: false,
    creationDate: "2024-03-15",
    patternName: "Pattern Alpha",
    diagramType: "ADI",
    antennaModel: "Model X100",
    bandMHz: "900,1800",
    frequencyMHz: "935,1840",
    gainDbi: 15.5,
    electricTiltExtracted: "2\u00b0",
    electricTiltCalc: "1.8\u00b0",
    patternCreator: "John Smith",
    originalFileName: "alpha_pattern.msi",
    channelType: "BCCH",
    version: "1.0",
    comments: "Initial measurement",
  },
  {
    id: "2",
    hidden: true,
    creationDate: "2024-06-20",
    patternName: "Pattern Beta",
    diagramType: "ENV",
    antennaModel: "Model Y200",
    bandMHz: "700,900,1800,2100",
    frequencyMHz: "740,935,1840,2140",
    gainDbi: 18.25,
    electricTiltExtracted: "4\u00b0",
    electricTiltCalc: "3.9\u00b0",
    patternCreator: "Jane Doe",
    originalFileName: "beta_pattern.msi",
    channelType: "TCH",
    version: "2.1",
    comments: "Revised after calibration",
  },
  {
    id: "3",
    hidden: false,
    creationDate: "2024-01-10",
    patternName: "Pattern Gamma",
    diagramType: "Basic",
    antennaModel: "Model Z300",
    bandMHz: "2100,2600",
    frequencyMHz: "2140,2630",
    gainDbi: 12.0,
    electricTiltExtracted: "6\u00b0",
    electricTiltCalc: "5.5\u00b0",
    patternCreator: "John Smith",
    originalFileName: "gamma_pattern.msi",
    channelType: "BCCH",
    version: "1.0",
    comments: "Low gain configuration",
  },
  {
    id: "4",
    hidden: true,
    creationDate: "2024-09-05",
    patternName: "Pattern Delta",
    diagramType: "ADI",
    antennaModel: "Model X100",
    bandMHz: "900",
    frequencyMHz: "935",
    gainDbi: 22.75,
    electricTiltExtracted: "0\u00b0",
    electricTiltCalc: "0.2\u00b0",
    patternCreator: "Alice Brown",
    originalFileName: "delta_pattern.msi",
    channelType: "PDCH",
    version: "3.0",
    comments: "High gain variant",
  },
  {
    id: "5",
    hidden: false,
    creationDate: "2024-11-30",
    patternName: "Pattern Epsilon",
    diagramType: "ENV",
    antennaModel: "Model Y200",
    bandMHz: "1800,2100",
    frequencyMHz: "1840,2140",
    gainDbi: 8.3,
    electricTiltExtracted: "10\u00b0",
    electricTiltCalc: "9.8\u00b0",
    patternCreator: "Jane Doe",
    originalFileName: "epsilon_pattern.msi",
    channelType: "TCH",
    version: "1.2",
    comments: "Wide beam configuration",
  },
];

describe("AntennaPatternTable", () => {
  // Phase 1: Basic rendering
  describe("rendering", () => {
    it("shows 'No results.' when data is empty", () => {
      render(<AntennaPatternTable data={[]} />);
      expect(screen.getByText("No results.")).toBeInTheDocument();
    });

    it("renders all 16 column headers (including select)", () => {
      render(<AntennaPatternTable data={testPatterns} />);

      const expectedHeaders = [
        "Hidden",
        "Creation date",
        "Pattern name",
        "Diagram type",
        "Antenna Model",
        "Band MHz",
        "Frequency MHz",
        "Gain dBi",
        "Electric tilt extracted",
        "Electric tilt calc",
        "Pattern creator",
        "Original file name",
        "Channel type",
        "Version",
        "Comments",
      ];

      for (const header of expectedHeaders) {
        expect(
          screen.getByRole("columnheader", { name: new RegExp(header) }),
        ).toBeInTheDocument();
      }
    });

    it("renders all data rows", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      const rows = screen.getAllByRole("row");
      // 1 header row + 5 data rows
      expect(rows).toHaveLength(6);
    });
  });

  // Phase 2: Column formatting
  describe("column formatting", () => {
    it("displays 'Yes' for hidden=true and 'No' for hidden=false", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      const rows = screen.getAllByRole("row");
      // Row 1 (index 1) is first data row (hidden=false), Row 2 is second (hidden=true)
      expect(within(rows[1]!).getAllByRole("cell")[1]).toHaveTextContent("No");
      expect(within(rows[2]!).getAllByRole("cell")[1]).toHaveTextContent("Yes");
    });

    it("displays creation date in dd/mm/yyyy format", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(screen.getByText("15/03/2024")).toBeInTheDocument();
      expect(screen.getByText("20/06/2024")).toBeInTheDocument();
    });

    it("displays gain with exactly 2 decimal places", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(screen.getByText("15.50")).toBeInTheDocument();
      expect(screen.getByText("18.25")).toBeInTheDocument();
      expect(screen.getByText("12.00")).toBeInTheDocument();
    });
  });

  // Phase 3: Sorting
  describe("sorting", () => {
    it("renders sortable headers as clickable buttons", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(
        screen.getByRole("button", { name: "Pattern name" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Gain dBi" }),
      ).toBeInTheDocument();
    });

    it("sorts by Pattern name ascending when header is clicked", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Pattern name" }));

      const rows = screen.getAllByRole("row").slice(1);
      const names = rows.map(
        (row) => within(row).getAllByRole("cell")[3]!.textContent,
      );
      expect(names).toEqual([
        "Pattern Alpha",
        "Pattern Beta",
        "Pattern Delta",
        "Pattern Epsilon",
        "Pattern Gamma",
      ]);
    });

    it("sorts by Pattern name descending on second click", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      const btn = screen.getByRole("button", { name: "Pattern name" });
      await user.click(btn);
      await user.click(btn);

      const rows = screen.getAllByRole("row").slice(1);
      const names = rows.map(
        (row) => within(row).getAllByRole("cell")[3]!.textContent,
      );
      expect(names).toEqual([
        "Pattern Gamma",
        "Pattern Epsilon",
        "Pattern Delta",
        "Pattern Beta",
        "Pattern Alpha",
      ]);
    });

    it("sorts Gain dBi numerically, not lexicographically", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Gain dBi" }));

      const rows = screen.getAllByRole("row").slice(1);
      const gains = rows.map((row) => {
        const cells = within(row).getAllByRole("cell");
        return cells[8]!.textContent;
      });
      // 8.30, 12.00, 15.50, 18.25, 22.75
      expect(gains).toEqual(["8.30", "12.00", "15.50", "18.25", "22.75"]);
    });
  });

  // Phase 4: Filter icon triggers
  describe("filter icon triggers", () => {
    it("renders filter icon buttons for filterable columns", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(
        screen.getByRole("button", { name: "Filter Hidden" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Filter Diagram type" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Filter Gain dBi" }),
      ).toBeInTheDocument();
    });

    it("does not render filter icons for non-filterable columns", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(
        screen.queryByRole("button", {
          name: "Filter Electric tilt extracted",
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Filter Electric tilt calc" }),
      ).not.toBeInTheDocument();
    });

    it("shows inactive filter icon when no filter is applied", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      const filterButton = screen.getByRole("button", {
        name: "Filter Pattern name",
      });
      // No active-filter badge in the badge bar => filter is inactive
      expect(
        screen.queryByText(/^Pattern name:/),
      ).not.toBeInTheDocument();
      expect(filterButton).toBeInTheDocument();
    });

    it("shows active filter icon when a filter is applied", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      await user.type(
        screen.getByPlaceholderText(/search pattern name/i),
        "Alpha",
      );
      const option = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(option);
      await user.keyboard("{Escape}");

      // Filter badge appears when the filter is active
      expect(
        screen.getByText("Pattern name: Pattern Alpha"),
      ).toBeInTheDocument();
    });
  });

  // Phase 5: Filters (via popover)
  describe("radio filter (Hidden column)", () => {
    it("renders Yes, No, and All radio options inside filter popover", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));

      expect(screen.getByRole("radio", { name: "Yes" })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "No" })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "All" })).toBeInTheDocument();
    });

    it("has 'All' selected by default", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));

      expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
    });

    it("filters to show only hidden rows when 'Yes' is selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "Yes" }));

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        expect(within(row).getAllByRole("cell")[1]).toHaveTextContent("Yes");
      }
    });

    it("filters to show only non-hidden rows when 'No' is selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "No" }));

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(3);
      for (const row of rows) {
        expect(within(row).getAllByRole("cell")[1]).toHaveTextContent("No");
      }
    });

    it("shows all rows when 'All' is selected after filtering", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "Yes" }));
      await user.click(screen.getByRole("radio", { name: "All" }));

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(5);
    });
  });

  describe("multi-select filter (Pattern name)", () => {
    it("renders a search input inside filter popover", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );

      expect(
        screen.getByPlaceholderText(/search pattern name/i),
      ).toBeInTheDocument();
    });

    it("shows 'Type to search...' when no search text is entered", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );

      expect(screen.getByText("Type to search...")).toBeInTheDocument();
      expect(screen.queryByRole("option")).not.toBeInTheDocument();
    });

    it("shows suggestions after typing with debounce", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      await user.type(
        screen.getByPlaceholderText(/search pattern name/i),
        "Alpha",
      );

      await waitFor(() => {
        expect(
          screen.getByRole("option", { name: "Pattern Alpha" }),
        ).toBeInTheDocument();
      });
    });

    it("filters rows when a suggestion is selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      await user.type(
        screen.getByPlaceholderText(/search pattern name/i),
        "Alpha",
      );
      const option = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(option);

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(1);
      expect(within(rows[0]!).getByText("Pattern Alpha")).toBeInTheDocument();
    });

    it("allows selecting multiple values", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );

      const input = screen.getByPlaceholderText(/search pattern name/i);
      await user.type(input, "Alpha");
      const alphaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(alphaOption);

      await user.type(input, "Beta");
      const betaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Beta" }),
      );
      await user.click(betaOption);

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
    });

    it("removes a selected value when its badge remove button is clicked", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );

      const input = screen.getByPlaceholderText(/search pattern name/i);
      await user.type(input, "Alpha");
      const option = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(option);

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(1);

      await user.click(
        screen.getByRole("button", { name: "Remove Pattern Alpha" }),
      );

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(5);
    });

    it("search is case insensitive", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      await user.type(
        screen.getByPlaceholderText(/search pattern name/i),
        "alpha",
      );

      await waitFor(() => {
        expect(
          screen.getByRole("option", { name: "Pattern Alpha" }),
        ).toBeInTheDocument();
      });
    });
  });

  describe("select filter (Diagram type)", () => {
    it("renders a Diagram type select with All as default", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Diagram type" }),
      );

      const select = screen.getByRole("combobox", { name: /diagram type/i });
      expect(select).toBeInTheDocument();
      expect(select).toHaveValue("all");
    });

    it("filters to only ADI rows when ADI is selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Diagram type" }),
      );
      await user.selectOptions(
        screen.getByRole("combobox", { name: /diagram type/i }),
        "ADI",
      );

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        expect(within(row).getAllByRole("cell")[4]).toHaveTextContent("ADI");
      }
    });

    it("shows all rows when All is selected after filtering", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Diagram type" }),
      );
      const select = screen.getByRole("combobox", { name: /diagram type/i });
      await user.selectOptions(select, "ADI");
      await user.selectOptions(select, "all");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(5);
    });
  });

  describe("number range filter (Gain dBi)", () => {
    it("renders min and max inputs for Gain dBi", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Gain dBi" }));

      expect(screen.getByPlaceholderText("Min")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Max")).toBeInTheDocument();
    });

    it("hides rows with gain below the min value", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Gain dBi" }));
      await user.type(screen.getByPlaceholderText("Min"), "16");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
      expect(screen.queryByText("15.50")).not.toBeInTheDocument();
      expect(screen.getByText("18.25")).toBeInTheDocument();
      expect(screen.getByText("22.75")).toBeInTheDocument();
    });

    it("hides rows with gain above the max value", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Gain dBi" }));
      await user.type(screen.getByPlaceholderText("Max"), "16");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(3);
      expect(screen.getByText("15.50")).toBeInTheDocument();
      expect(screen.queryByText("18.25")).not.toBeInTheDocument();
    });

    it("shows only rows within the min-max range", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Gain dBi" }));
      await user.type(screen.getByPlaceholderText("Min"), "10");
      await user.type(screen.getByPlaceholderText("Max"), "20");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(3);
      expect(screen.queryByText("8.30")).not.toBeInTheDocument();
      expect(screen.queryByText("22.75")).not.toBeInTheDocument();
      expect(screen.getByText("12.00")).toBeInTheDocument();
      expect(screen.getByText("15.50")).toBeInTheDocument();
      expect(screen.getByText("18.25")).toBeInTheDocument();
    });
  });

  describe("date range filter (Creation date)", () => {
    it("renders From date and To date inputs", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Creation date" }),
      );

      expect(screen.getByLabelText("From date")).toBeInTheDocument();
      expect(screen.getByLabelText("To date")).toBeInTheDocument();
    });

    it("hides rows before the from date", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Creation date" }),
      );
      // Set from date to 2024-06-01 — should exclude 2024-01-10 and 2024-03-15
      await user.type(screen.getByLabelText("From date"), "2024-06-01");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(3);
      expect(screen.queryByText("15/03/2024")).not.toBeInTheDocument();
      expect(screen.queryByText("10/01/2024")).not.toBeInTheDocument();
    });

    it("hides rows after the to date", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Creation date" }),
      );
      // Set to date to 2024-06-30 — should exclude 2024-09-05 and 2024-11-30
      await user.type(screen.getByLabelText("To date"), "2024-06-30");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(3);
      expect(screen.queryByText("05/09/2024")).not.toBeInTheDocument();
      expect(screen.queryByText("30/11/2024")).not.toBeInTheDocument();
    });

    it("shows only rows within the date range", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Creation date" }),
      );
      await user.type(screen.getByLabelText("From date"), "2024-03-01");
      await user.type(screen.getByLabelText("To date"), "2024-07-01");

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
      expect(screen.getByText("15/03/2024")).toBeInTheDocument();
      expect(screen.getByText("20/06/2024")).toBeInTheDocument();
    });
  });

  describe("active filter badges", () => {
    it("shows a filter badge when a radio filter is applied", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "Yes" }));

      expect(screen.getByText("Filters:")).toBeInTheDocument();
      expect(screen.getByText("Hidden: yes")).toBeInTheDocument();
    });

    it("shows individual badges for multi-select filter values", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      const input = screen.getByPlaceholderText(/search pattern name/i);
      await user.type(input, "Alpha");
      const alphaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(alphaOption);
      await user.type(input, "Beta");
      const betaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Beta" }),
      );
      await user.click(betaOption);

      expect(
        screen.getByText("Pattern name: Pattern Alpha"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Pattern name: Pattern Beta"),
      ).toBeInTheDocument();
    });

    it("removes a filter when its badge X is clicked", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "No" }));

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(3);

      await user.click(
        screen.getByRole("button", {
          name: "Remove filter Hidden: no",
        }),
      );

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(5);
    });

    it("removes individual multi-select badge without clearing others", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(
        screen.getByRole("button", { name: "Filter Pattern name" }),
      );
      const input = screen.getByPlaceholderText(/search pattern name/i);
      await user.type(input, "Alpha");
      const alphaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Alpha" }),
      );
      await user.click(alphaOption);
      await user.type(input, "Beta");
      const betaOption = await waitFor(() =>
        screen.getByRole("option", { name: "Pattern Beta" }),
      );
      await user.click(betaOption);

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(2);

      await user.click(
        screen.getByRole("button", {
          name: "Remove filter Pattern name: Pattern Alpha",
        }),
      );

      expect(screen.getAllByRole("row").slice(1)).toHaveLength(1);
      expect(
        screen.queryByText("Pattern name: Pattern Alpha"),
      ).not.toBeInTheDocument();
      expect(
        screen.getByText("Pattern name: Pattern Beta"),
      ).toBeInTheDocument();
    });

    it("Clear all button removes all filters", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "No" }));
      await user.keyboard("{Escape}");

      await user.click(
        screen.getByRole("button", { name: "Filter Gain dBi" }),
      );
      await user.type(screen.getByPlaceholderText("Min"), "10");
      await user.keyboard("{Escape}");

      expect(screen.getByText("Filters:")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Clear all" }));

      expect(screen.queryByText("Filters:")).not.toBeInTheDocument();
      expect(screen.getAllByRole("row").slice(1)).toHaveLength(5);
    });

    it("hides the filter bar when no filters are active", () => {
      render(<AntennaPatternTable data={testPatterns} />);
      expect(screen.queryByText("Filters:")).not.toBeInTheDocument();
    });
  });

  // Phase 6: Combined behavior
  describe("combined behavior", () => {
    it("sorting works after filtering", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "No" }));
      await user.keyboard("{Escape}");

      await user.click(screen.getByRole("button", { name: "Pattern name" }));

      const rows = screen.getAllByRole("row").slice(1);
      const names = rows.map(
        (row) => within(row).getAllByRole("cell")[3]!.textContent,
      );
      expect(names).toEqual([
        "Pattern Alpha",
        "Pattern Epsilon",
        "Pattern Gamma",
      ]);
    });

    it("multiple column filters combine with AND logic", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Hidden" }));
      await user.click(screen.getByRole("radio", { name: "No" }));
      await user.keyboard("{Escape}");

      await user.click(
        screen.getByRole("button", { name: "Filter Diagram type" }),
      );
      await user.selectOptions(
        screen.getByRole("combobox", { name: /diagram type/i }),
        "ADI",
      );

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(1);
      expect(within(rows[0]!).getAllByRole("cell")[1]).toHaveTextContent("No");
      expect(within(rows[0]!).getAllByRole("cell")[4]).toHaveTextContent("ADI");
    });

    it("shows the filtered empty message when filters exclude all rows", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={testPatterns} />);

      await user.click(screen.getByRole("button", { name: "Filter Gain dBi" }));
      await user.type(screen.getByPlaceholderText("Min"), "999");

      expect(
        screen.getByText("No patterns match the current filters."),
      ).toBeInTheDocument();
    });
  });

  // Phase 7: Row click opens pattern dialog
  describe("row click opens pattern dialog", () => {
    const dataWithPatterns = [
      {
        ...testPatterns[0]!,
        horizontalPattern: Array.from({ length: 360 }, (_, i) => ({
          angle: i,
          attenuation: i * 0.1,
        })),
        verticalPattern: Array.from({ length: 360 }, (_, i) => ({
          angle: i,
          attenuation: i * 0.05,
        })),
      },
    ];

    it("opens a dialog when a data row is clicked", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      const dataRows = screen.getAllByRole("row").slice(1);
      await user.click(dataRows[0]!);

      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(
        within(dialog).getByRole("heading", {
          name: dataWithPatterns[0]!.patternName,
        }),
      ).toBeInTheDocument();
    });

    it("shows the polar chart inside the dialog", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      const dataRows = screen.getAllByRole("row").slice(1);
      await user.click(dataRows[0]!);

      expect(
        screen.getByLabelText("Horizontal radiation pattern"),
      ).toBeInTheDocument();
    });

    it("rows have a pointer cursor", () => {
      render(<AntennaPatternTable data={dataWithPatterns} />);
      const dataRows = screen.getAllByRole("row").slice(1);
      expect(dataRows[0]).toHaveClass("cursor-pointer");
    });
  });

  // Phase 8: Row selection and comparison
  describe("row selection and comparison", () => {
    const dataWithPatterns = testPatterns.map((p) => ({
      ...p,
      horizontalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i * 0.1,
      })),
      verticalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i * 0.05,
      })),
    }));

    it("renders a checkbox in each data row", () => {
      render(<AntennaPatternTable data={dataWithPatterns} />);
      const checkboxes = screen.getAllByRole("checkbox");
      expect(checkboxes).toHaveLength(dataWithPatterns.length);
    });

    it("checkbox has accessible label", () => {
      render(<AntennaPatternTable data={dataWithPatterns} />);
      expect(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      ).toBeInTheDocument();
    });

    it("clicking a checkbox does not open the pattern dialog", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      const checkbox = screen.getByRole("checkbox", {
        name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
      });
      await user.click(checkbox);

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("does not show Compare button when fewer than 2 rows are selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );

      expect(
        screen.queryByRole("button", { name: /compare/i }),
      ).not.toBeInTheDocument();
    });

    it("shows Compare button when exactly 2 rows are selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[1]!.patternName} for comparison`,
        }),
      );

      expect(
        screen.getByRole("button", { name: /compare/i }),
      ).toBeInTheDocument();
    });

    it("allows selecting up to 4 rows for comparison", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      for (let i = 0; i < 4; i += 1) {
        await user.click(
          screen.getByRole("checkbox", {
            name: `Select ${dataWithPatterns[i]!.patternName} for comparison`,
          }),
        );
      }

      // The 5th checkbox should now be disabled
      const fifthCheckbox = screen.getByRole("checkbox", {
        name: `Select ${dataWithPatterns[4]!.patternName} for comparison`,
      });
      expect(fifthCheckbox).toBeDisabled();
    });

    it("only shows the Combine button when exactly 2 rows are selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      // Select 2 → Combine visible
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[1]!.patternName} for comparison`,
        }),
      );
      expect(
        screen.getByRole("button", { name: /combine/i }),
      ).toBeInTheDocument();

      // Add a 3rd → Combine hidden, Compare still visible
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[2]!.patternName} for comparison`,
        }),
      );
      expect(
        screen.queryByRole("button", { name: /combine/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /compare/i }),
      ).toBeInTheDocument();
    });

    it("clicking Compare opens comparison dialog", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[1]!.patternName} for comparison`,
        }),
      );

      await user.click(screen.getByRole("button", { name: /compare/i }));

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: /Pattern Comparison/ }),
      ).toBeInTheDocument();
    });

    it("deselecting a row removes the Compare button", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      const first = screen.getByRole("checkbox", {
        name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
      });
      await user.click(first);
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[1]!.patternName} for comparison`,
        }),
      );

      expect(
        screen.getByRole("button", { name: /compare/i }),
      ).toBeInTheDocument();

      await user.click(first);

      expect(
        screen.queryByRole("button", { name: /compare/i }),
      ).not.toBeInTheDocument();
    });
  });

  // Phase 9: Combine patterns
  describe("combine patterns", () => {
    const dataWithPatterns = testPatterns.map((p) => ({
      ...p,
      horizontalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i * 0.1,
      })),
      verticalPattern: Array.from({ length: 360 }, (_, i) => ({
        angle: i,
        attenuation: i * 0.05,
      })),
    }));

    function CombineWrapper() {
      const [data, setData] = useState<AntennaPattern[]>(dataWithPatterns);
      return (
        <AntennaPatternTable
          data={data}
          onAdd={(pattern) => {
            setData((prev) => [...prev, pattern]);
          }}
        />
      );
    }

    async function selectTwoPatterns(user: ReturnType<typeof userEvent.setup>) {
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );
      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[1]!.patternName} for comparison`,
        }),
      );
    }

    it("shows Combine button when exactly 2 rows are selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      await selectTwoPatterns(user);

      expect(
        screen.getByRole("button", { name: /combine/i }),
      ).toBeInTheDocument();
    });

    it("does not show Combine button when fewer than 2 rows are selected", async () => {
      const user = userEvent.setup();
      render(<AntennaPatternTable data={dataWithPatterns} />);

      await user.click(
        screen.getByRole("checkbox", {
          name: `Select ${dataWithPatterns[0]!.patternName} for comparison`,
        }),
      );

      expect(
        screen.queryByRole("button", { name: /combine/i }),
      ).not.toBeInTheDocument();
    });

    it("clicking Combine opens a dialog with operation radios and a name input", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeInTheDocument();
      expect(
        within(dialog).getByRole("radio", { name: /envelope/i }),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("radio", { name: /average/i }),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("radio", { name: /difference/i }),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      ).toBeInTheDocument();
    });

    it("envelope is selected by default", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).getByRole("radio", { name: /envelope/i }),
      ).toBeChecked();
    });

    it("saving with the default settings adds a new row to the table", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      );

      // 1 header + 5 original + 1 new combined = 7 rows
      const rows = screen.getAllByRole("row");
      expect(rows).toHaveLength(7);
    });

    it("combined row uses the default name format", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      );

      expect(
        screen.getByText(
          `${dataWithPatterns[0]!.patternName}_${dataWithPatterns[1]!.patternName}_envelope`,
        ),
      ).toBeInTheDocument();
    });

    it("envelope operation produces an ENV diagram type row", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      );

      const rows = screen.getAllByRole("row");
      const lastRow = rows[rows.length - 1]!;
      // Diagram type is the 5th cell (index 4: select, hidden, date, name, diagramType)
      expect(within(lastRow).getAllByRole("cell")[4]).toHaveTextContent("ENV");
    });

    it("difference operation produces a Basic diagram type row", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      await user.click(
        within(dialog).getByRole("radio", { name: /difference/i }),
      );
      await user.click(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      );

      const rows = screen.getAllByRole("row");
      const lastRow = rows[rows.length - 1]!;
      expect(within(lastRow).getAllByRole("cell")[4]).toHaveTextContent("Basic");
    });

    it("clears selection and closes dialog after saving", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      await user.click(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      );

      // Dialog should be closed
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      // Both Compare and Combine buttons should be gone
      expect(
        screen.queryByRole("button", { name: /compare/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /combine/i }),
      ).not.toBeInTheDocument();
    });

    it("save button is disabled when name is empty", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      const dialog = screen.getByRole("dialog");
      const nameInput = within(dialog).getByLabelText(/new pattern name/i);
      await user.clear(nameInput);

      expect(
        within(dialog).getByRole("button", { name: /save pattern/i }),
      ).toBeDisabled();
    });

    it("closing the dialog without confirming does not add a row", async () => {
      const user = userEvent.setup();
      render(<CombineWrapper />);

      await selectTwoPatterns(user);
      await user.click(screen.getByRole("button", { name: /combine/i }));

      // Press Escape to close the dialog
      await user.keyboard("{Escape}");

      // Should still have only the original 5 data rows
      const rows = screen.getAllByRole("row");
      expect(rows).toHaveLength(6);
    });
  });
});
