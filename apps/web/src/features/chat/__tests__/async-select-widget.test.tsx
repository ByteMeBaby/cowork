import { render, screen, waitFor } from "~/test/render";
import { AsyncSelectWidget } from "../components/widgets/async-select-widget";
import type { SelectOption } from "../types";

const OPTIONS: SelectOption[] = [
  { label: "K742215", value: "K742215" },
  { label: "K742216", value: "K742216" },
  { label: "K800100", value: "K800100" },
];

const noop = () => undefined;

function createSearch(results: SelectOption[] = OPTIONS) {
  return (query: string): Promise<SelectOption[]> => {
    if (query === "") {
      return Promise.resolve(results);
    }
    return Promise.resolve(
      results.filter(
        (opt) =>
          opt.label.toLowerCase().includes(query.toLowerCase()) ||
          opt.value.toLowerCase().includes(query.toLowerCase()),
      ),
    );
  };
}

describe("AsyncSelectWidget", () => {
  it("shows loading state initially", () => {
    render(
      <AsyncSelectWidget
        search={createSearch()}
        query=""
        highlightIndex={0}
        onSelect={noop}
      />,
    );

    expect(screen.getByText(/searching/i)).toBeInTheDocument();
  });

  it("displays results after search completes", async () => {
    render(
      <AsyncSelectWidget
        search={createSearch()}
        query=""
        highlightIndex={0}
        onSelect={noop}
        debounceMs={0}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("K742215")).toBeInTheDocument();
      expect(screen.getByText("K742216")).toBeInTheDocument();
      expect(screen.getByText("K800100")).toBeInTheDocument();
    });
  });

  it("filters results based on query", async () => {
    render(
      <AsyncSelectWidget
        search={createSearch()}
        query="K7422"
        highlightIndex={0}
        onSelect={noop}
        debounceMs={0}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("K742215")).toBeInTheDocument();
      expect(screen.getByText("K742216")).toBeInTheDocument();
    });

    expect(screen.queryByText("K800100")).not.toBeInTheDocument();
  });

  it("shows no matches message for empty results", async () => {
    render(
      <AsyncSelectWidget
        search={createSearch([])}
        query="nonexistent"
        highlightIndex={0}
        onSelect={noop}
        debounceMs={0}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/no matches/i)).toBeInTheDocument();
    });
  });

  it("highlights the correct item", async () => {
    render(
      <AsyncSelectWidget
        search={createSearch()}
        query=""
        highlightIndex={1}
        onSelect={noop}
        debounceMs={0}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("K742216")).toBeInTheDocument();
    });

    const items = screen.getAllByRole("button");
    expect(items[1]?.dataset.highlighted).toBe("true");
  });
});
