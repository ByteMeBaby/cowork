import { render, screen, userEvent } from "~/test/render";
import { ModelSelector } from "../model-selector";

const MODELS = [
  { id: "qwen-2.5", name: "Qwen 2.5" },
  { id: "llama-3.1", name: "Llama 3.1" },
];

describe("ModelSelector", () => {
  it("renders a model selector", () => {
    render(
      <ModelSelector
        models={MODELS}
        selectedModelId="qwen-2.5"
        onModelChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("combobox", { name: /model/i }),
    ).toBeInTheDocument();
  });

  it("displays the selected model name", () => {
    render(
      <ModelSelector
        models={MODELS}
        selectedModelId="qwen-2.5"
        onModelChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: /model/i })).toHaveTextContent(
      "Qwen 2.5",
    );
  });

  it("shows all available models when opened", async () => {
    const user = userEvent.setup();
    render(
      <ModelSelector
        models={MODELS}
        selectedModelId="qwen-2.5"
        onModelChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: /model/i }));

    expect(
      screen.getByRole("option", { name: "Qwen 2.5" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Llama 3.1" }),
    ).toBeInTheDocument();
  });

  it("calls onModelChange when a different model is selected", async () => {
    const onModelChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ModelSelector
        models={MODELS}
        selectedModelId="qwen-2.5"
        onModelChange={onModelChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: /model/i }));
    await user.click(screen.getByRole("option", { name: "Llama 3.1" }));

    expect(onModelChange).toHaveBeenCalledWith("llama-3.1");
  });

  it("is disabled when isLoading is true", () => {
    render(
      <ModelSelector
        models={[]}
        selectedModelId={undefined}
        onModelChange={vi.fn()}
        isLoading
      />,
    );

    expect(screen.getByRole("combobox", { name: /model/i })).toBeDisabled();
  });

  it("filters models when the user types in the search input", async () => {
    const user = userEvent.setup();
    render(
      <ModelSelector
        models={MODELS}
        selectedModelId="qwen-2.5"
        onModelChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: /model/i }));
    await user.type(screen.getByPlaceholderText("Search..."), "llama");

    expect(
      screen.getByRole("option", { name: "Llama 3.1" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Qwen 2.5" }),
    ).not.toBeInTheDocument();
  });

  it("shows placeholder when no models are available", () => {
    render(
      <ModelSelector
        models={[]}
        selectedModelId={undefined}
        onModelChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: /model/i })).toHaveTextContent(
      /no models/i,
    );
  });
});
