import { useState } from "react";
import { render, screen, userEvent, waitFor } from "~/test/render";
import { TokenInput } from "../components/token-input";
import type { PromptSegment, Token, TokenFieldType, TokenInputProps, SelectOption } from "../types";
import { CircleDot, Hash, Calendar, Radio } from "lucide-react";

// === Test field types ===

const STATUS_FIELD: TokenFieldType = {
  id: "status",
  label: "Status",
  icon: CircleDot,
  description: "Filter by status",
  widget: {
    widgetType: "select",
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
      { label: "Pending", value: "pending" },
    ],
  },
  color: { bg: "rgb(200, 220, 255)", text: "rgb(30, 60, 120)" },
};

const PRIORITY_FIELD: TokenFieldType = {
  id: "priority",
  label: "Priority",
  icon: Hash,
  description: "Priority level",
  widget: {
    widgetType: "number",
    min: 1,
    max: 5,
  },
  color: { bg: "rgb(255, 220, 200)", text: "rgb(120, 60, 30)" },
};

const DATE_FIELD: TokenFieldType = {
  id: "date",
  label: "Date",
  icon: Calendar,
  description: "Pick a date",
  widget: { widgetType: "date" },
  color: { bg: "rgb(220, 200, 255)", text: "rgb(80, 40, 120)" },
};

const PATTERN_OPTIONS: SelectOption[] = [
  { label: "K742215", value: "K742215" },
  { label: "K742216", value: "K742216" },
  { label: "K800100", value: "K800100" },
];

const PATTERN_FIELD: TokenFieldType = {
  id: "pattern",
  label: "Pattern Name",
  icon: Radio,
  description: "Pick an antenna pattern",
  widget: {
    widgetType: "async-select",
    debounceMs: 0,
    search: (query: string) => {
      if (query === "") {
        return Promise.resolve(PATTERN_OPTIONS);
      }
      return Promise.resolve(
        PATTERN_OPTIONS.filter((opt) =>
          opt.label.toLowerCase().includes(query.toLowerCase()),
        ),
      );
    },
  },
  color: { bg: "rgb(220, 240, 255)", text: "rgb(20, 60, 120)" },
};

const FIELD_TYPES = [STATUS_FIELD, PRIORITY_FIELD, DATE_FIELD, PATTERN_FIELD];

// === Controlled wrapper ===

function ControlledTokenInput(
  props: Partial<TokenInputProps> & {
    initialSegments?: PromptSegment[];
  },
) {
  const { initialSegments = [], ...rest } = props;
  const [segments, setSegments] = useState<PromptSegment[]>(initialSegments);
  const [sent, setSent] = useState<PromptSegment[] | null>(null);

  return (
    <>
      <TokenInput
        segments={segments}
        onSegmentsChange={setSegments}
        onSend={(segs) => {
          setSent(segs);
        }}
        fieldTypes={FIELD_TYPES}
        {...rest}
      />
      {sent !== null && (
        <div data-testid="sent-segment-count">{String(sent.length)}</div>
      )}
      {sent !== null && (
        <div data-testid="sent-text">
          {sent
            .map((s) => (s.type === "text" ? s.value : `[${s.token.label}]`))
            .join("")}
        </div>
      )}
    </>
  );
}

describe("TokenInput", () => {
  describe("rendering", () => {
    it("renders a textbox with default aria-label", () => {
      render(<ControlledTokenInput />);

      expect(
        screen.getByRole("textbox", { name: /chat message/i }),
      ).toBeInTheDocument();
    });

    it("renders a textbox with custom aria-label", () => {
      render(<ControlledTokenInput label="Prompt" />);

      expect(
        screen.getByRole("textbox", { name: /prompt/i }),
      ).toBeInTheDocument();
    });

    it("renders a disabled send button when empty", () => {
      render(<ControlledTokenInput />);

      expect(
        screen.getByRole("button", { name: /send message/i }),
      ).toBeDisabled();
    });

    it("renders an enabled send button when segments contain text", () => {
      render(
        <ControlledTokenInput
          initialSegments={[{ type: "text", value: "hello" }]}
        />,
      );

      expect(
        screen.getByRole("button", { name: /send message/i }),
      ).toBeEnabled();
    });

    it("renders an enabled send button when segments contain tokens", () => {
      const token: Token = {
        id: "tok-1",
        fieldTypeId: "status",
        value: "active",
        label: "Active",
      };
      render(
        <ControlledTokenInput
          initialSegments={[{ type: "token", token }]}
        />,
      );

      expect(
        screen.getByRole("button", { name: /send message/i }),
      ).toBeEnabled();
    });

    it("renders inline token spans for token segments", () => {
      const token: Token = {
        id: "tok-1",
        fieldTypeId: "status",
        value: "active",
        label: "Active",
      };
      render(
        <ControlledTokenInput
          initialSegments={[
            { type: "text", value: "Filter by " },
            { type: "token", token },
          ]}
        />,
      );

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      expect(editor.textContent).toContain("Active");
      const tokenSpan = editor.querySelector("[data-token-id]");
      expect(tokenSpan).not.toBeNull();
    });
  });

  describe("send behavior", () => {
    it("calls onSend when Shift+Enter is pressed with text content", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "hello{Shift>}{Enter}{/Shift}");

      expect(screen.getByTestId("sent-text")).toHaveTextContent("hello");
    });

    it("calls onSend when Shift+Enter is pressed with token segments", async () => {
      const user = userEvent.setup();
      const token: Token = {
        id: "tok-1",
        fieldTypeId: "status",
        value: "active",
        label: "Active",
      };
      render(
        <ControlledTokenInput
          initialSegments={[{ type: "token", token }]}
        />,
      );

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.keyboard("{Shift>}{Enter}{/Shift}");

      expect(screen.getByTestId("sent-segment-count")).toHaveTextContent("1");
    });

    it("does not send on plain Enter", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "hello{Enter}");

      expect(screen.queryByTestId("sent-text")).not.toBeInTheDocument();
    });

    it("calls onSend when send button is clicked", async () => {
      const user = userEvent.setup();
      render(
        <ControlledTokenInput
          initialSegments={[{ type: "text", value: "hello" }]}
        />,
      );

      await user.click(
        screen.getByRole("button", { name: /send message/i }),
      );

      expect(screen.getByTestId("sent-text")).toHaveTextContent("hello");
    });

    it("does not send when only whitespace", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "   {Shift>}{Enter}{/Shift}");

      expect(screen.queryByTestId("sent-text")).not.toBeInTheDocument();
    });
  });

  describe("@ trigger and type-select dropdown", () => {
    it("opens the type list dropdown when @ is typed", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");

      await waitFor(() => {
        expect(screen.getByTestId("token-dropdown")).toBeInTheDocument();
        expect(screen.getByText("Status")).toBeInTheDocument();
        expect(screen.getByText("Priority")).toBeInTheDocument();
        expect(screen.getByText("Date")).toBeInTheDocument();
      });
    });

    it("filters the type list as the user types after @", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@sta");

      await waitFor(() => {
        expect(screen.getByText("Status")).toBeInTheDocument();
        expect(screen.queryByText("Priority")).not.toBeInTheDocument();
        expect(screen.queryByText("Date")).not.toBeInTheDocument();
      });
    });

    it("does not open dropdown when no fieldTypes are provided", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput fieldTypes={[]} />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");

      expect(screen.queryByTestId("token-dropdown")).not.toBeInTheDocument();
    });

    it("closes dropdown on Escape", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");

      await waitFor(() => {
        expect(screen.getByTestId("token-dropdown")).toBeInTheDocument();
      });

      await user.keyboard("{Escape}");

      expect(screen.queryByTestId("token-dropdown")).not.toBeInTheDocument();
    });

    it("selects a field type on click and transitions to value-select phase", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");

      await waitFor(() => {
        expect(screen.getByText("Status")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Status"));

      await waitFor(() => {
        expect(screen.getByText("Active")).toBeInTheDocument();
        expect(screen.getByText("Inactive")).toBeInTheDocument();
        expect(screen.getByText("Pending")).toBeInTheDocument();
      });
    });
  });

  describe("value-select phase (select widget)", () => {
    it("inserts an inline token when an option is selected", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");

      await waitFor(() => {
        expect(screen.getByText("Status")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Status"));

      await waitFor(() => {
        expect(screen.getByText("Active")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Active"));

      // Dropdown should close, token should be inline in the editor
      await waitFor(() => {
        expect(screen.queryByTestId("token-dropdown")).not.toBeInTheDocument();
      });
      const tokenSpan = editor.querySelector("[data-token-id]");
      expect(tokenSpan).not.toBeNull();
      expect(tokenSpan?.textContent).toBe("Active");
    });
  });

  describe("value-select phase (number widget)", () => {
    it("inserts an inline token when Set is clicked with a valid number", async () => {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@pri");

      await waitFor(() => {
        expect(screen.getByText("Priority")).toBeInTheDocument();
      });

      await user.click(screen.getByText("Priority"));

      await waitFor(() => {
        expect(
          screen.getByRole("spinbutton", { name: /enter number/i }),
        ).toBeInTheDocument();
      });

      await user.type(
        screen.getByRole("spinbutton", { name: /enter number/i }),
        "3",
      );
      await user.click(screen.getByRole("button", { name: /set/i }));

      await waitFor(() => {
        expect(screen.queryByTestId("token-dropdown")).not.toBeInTheDocument();
      });
      const tokenSpan = editor.querySelector("[data-token-id]");
      expect(tokenSpan).not.toBeNull();
    });
  });

  describe("value-select phase (async-select widget)", () => {
    async function openPatternValueSelect() {
      const user = userEvent.setup();
      render(<ControlledTokenInput />);
      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.type(editor, "@");
      // Pick the "Pattern Name" field type from the dropdown
      await user.click(
        await screen.findByRole("button", { name: /pattern name/i }),
      );
      // Wait for the async-select widget to load its initial results
      await waitFor(() => {
        expect(screen.getByText("K742215")).toBeInTheDocument();
      });
      return { user, editor };
    }

    it("navigates initial async results with ArrowDown without typing", async () => {
      const { user, editor } = await openPatternValueSelect();
      editor.focus();

      // Move highlight from index 0 to index 1, then select with Enter
      await user.keyboard("{ArrowDown}{Enter}");

      await waitFor(() => {
        const tokenSpan = editor.querySelector("[data-token-id]");
        expect(tokenSpan).not.toBeNull();
        expect(tokenSpan?.textContent).toContain("K742216");
      });
    });

    it("selects the first item with Enter alone after async results load", async () => {
      const { user, editor } = await openPatternValueSelect();
      editor.focus();

      await user.keyboard("{Enter}");

      await waitFor(() => {
        const tokenSpan = editor.querySelector("[data-token-id]");
        expect(tokenSpan).not.toBeNull();
        expect(tokenSpan?.textContent).toContain("K742215");
      });
    });

    it("filters and navigates after the user types more characters", async () => {
      const { user, editor } = await openPatternValueSelect();
      editor.focus();
      await user.keyboard("80");

      await waitFor(() => {
        expect(screen.getByText("K800100")).toBeInTheDocument();
      });

      await user.keyboard("{Enter}");

      await waitFor(() => {
        const tokenSpan = editor.querySelector("[data-token-id]");
        expect(tokenSpan?.textContent).toContain("K800100");
      });
    });
  });

  describe("keyboard hints", () => {
    it("shows keyboard hint labels", () => {
      render(<ControlledTokenInput />);

      expect(screen.getByText("insert field")).toBeInTheDocument();
      expect(screen.getByText("send")).toBeInTheDocument();
    });
  });
});
