import { fireEvent } from "@testing-library/react";
import { render, screen, userEvent, waitFor } from "~/test/render";
import { ChatPanelProvider, useChatPanel } from "../chat-panel-context";
import { ChatPanel } from "../components/chat-panel";
import { ChatToggleButton } from "../components/chat-toggle-button";
import type { TokenFilter } from "../types";

function buildMsiContent(name: string): string {
  const lines = [
    `NAME ${name}`,
    "MAKE TestVendor",
    "FREQUENCY 1900 MHz",
    "GAIN 17 dBi",
    "TILT 0",
    "COMMENT test",
    "HORIZONTAL 360",
  ];
  for (let i = 0; i < 360; i++) {
    lines.push(`${String(i)} 0`);
  }
  lines.push("VERTICAL 360");
  for (let i = 0; i < 360; i++) {
    lines.push(`${String(i)} 0`);
  }
  return lines.join("\r\n") + "\r\n";
}

function makeMsiFile(fileName: string, name = "Test Antenna"): File {
  return new File([buildMsiContent(name)], fileName, {
    type: "application/octet-stream",
  });
}

function renderChatPanel() {
  return render(
    <ChatPanelProvider>
      <ChatPanel />
      <ChatToggleButton />
    </ChatPanelProvider>,
  );
}

function ApplyFiltersRegistrar({
  onApplyFilters,
}: {
  onApplyFilters: (filters: TokenFilter[]) => void;
}) {
  const { setApplyFilters } = useChatPanel();
  setApplyFilters(onApplyFilters);
  return null;
}

function renderChatPanelWithFilters(
  onApplyFilters: (filters: TokenFilter[]) => void,
) {
  return render(
    <ChatPanelProvider>
      <ApplyFiltersRegistrar onApplyFilters={onApplyFilters} />
      <ChatPanel />
      <ChatToggleButton />
    </ChatPanelProvider>,
  );
}

describe("ChatPanel", () => {
  it("renders a toggle button to open chat", () => {
    renderChatPanel();

    expect(
      screen.getByRole("button", { name: /open chat/i }),
    ).toBeInTheDocument();
  });

  it("does not show the chat input when panel is closed", () => {
    renderChatPanel();

    expect(
      screen.queryByRole("textbox", { name: /chat message/i }),
    ).not.toBeInTheDocument();
  });

  it("opens the panel when toggle button is clicked", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByRole("textbox", { name: /chat message/i }),
    ).toBeInTheDocument();
  });

  it("shows a close button when panel is open", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByRole("button", { name: /close chat/i }),
    ).toBeInTheDocument();
  });

  it("closes the panel when close button is clicked", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));
    await user.click(screen.getByRole("button", { name: /close chat/i }));

    expect(
      screen.queryByRole("textbox", { name: /chat message/i }),
    ).not.toBeInTheDocument();
  });

  it("clears input text when panel is closed and reopened", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));
    await user.type(
      screen.getByRole("textbox", { name: /chat message/i }),
      "hello",
    );
    await user.click(screen.getByRole("button", { name: /close chat/i }));
    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByRole("textbox", { name: /chat message/i }),
    ).toHaveTextContent("");
  });

  it("shows empty message placeholder when panel is open", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByText(/messages will appear here/i),
    ).toBeInTheDocument();
  });

  it("keeps panel open after sending a message", async () => {
    const user = userEvent.setup();
    renderChatPanel();

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    const editor = screen.getByRole("textbox", { name: /chat message/i });
    await user.type(editor, "hello{Shift>}{Enter}{/Shift}");

    await waitFor(() => {
      expect(
        screen.getByRole("textbox", { name: /chat message/i }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("textbox", { name: /chat message/i }),
    ).toHaveTextContent("");
  });

  describe("file attachments", () => {
    async function openPanel() {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));
      return user;
    }

    it("exposes a paperclip button when the panel is open", async () => {
      await openPanel();

      expect(
        screen.getByRole("button", { name: /attach files/i }),
      ).toBeInTheDocument();
    });

    it("attaches a valid MSI file uploaded via the file input", async () => {
      const user = await openPanel();
      const fileInput = screen.getByLabelText(/attach msi files/i);

      await user.upload(fileInput, makeMsiFile("kathrein.msi", "K742265"));

      await waitFor(() => {
        expect(screen.getByText(/kathrein\.msi/i)).toBeInTheDocument();
      });
      expect(screen.getByText(/k742265/i)).toBeInTheDocument();
    });

    it("removes an attachment when the chip remove button is clicked", async () => {
      const user = await openPanel();
      const fileInput = screen.getByLabelText(/attach msi files/i);

      await user.upload(fileInput, makeMsiFile("kathrein.msi"));

      await waitFor(() => {
        expect(screen.getByText(/kathrein\.msi/i)).toBeInTheDocument();
      });

      await user.click(
        screen.getByRole("button", { name: /remove kathrein\.msi/i }),
      );

      expect(screen.queryByText(/kathrein\.msi/i)).not.toBeInTheDocument();
    });

    it("rejects non-MSI files with an error message", async () => {
      await openPanel();
      const fileInput = screen.getByLabelText(/attach msi files/i);

      // Bypass userEvent.upload — it filters by the `accept` attribute
      // before the change handler runs. We're testing the JS guard.
      const txtFile = new File(["plain text"], "notes.txt", {
        type: "text/plain",
      });
      Object.defineProperty(fileInput, "files", {
        value: [txtFile],
        configurable: true,
      });
      fireEvent.change(fileInput);

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(
          /only \.msi files/i,
        );
      });
      expect(screen.queryByText(/notes\.txt/i)).not.toBeInTheDocument();
    });

    it("clears attachments after the message is sent", async () => {
      const user = await openPanel();
      const fileInput = screen.getByLabelText(/attach msi files/i);

      await user.upload(fileInput, makeMsiFile("kathrein.msi"));

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /remove kathrein\.msi/i }),
        ).toBeInTheDocument();
      });

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.click(editor);
      await user.keyboard("{Shift>}{Enter}{/Shift}");

      await waitFor(() => {
        expect(
          screen.queryByRole("button", { name: /remove kathrein\.msi/i }),
        ).not.toBeInTheDocument();
      });
    });

    it("shows a drop overlay while a file is being dragged over the panel", async () => {
      await openPanel();
      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }

      const dataTransfer = {
        types: ["Files"],
        files: [makeMsiFile("kathrein.msi")],
      };

      fireEvent.dragEnter(aside, { dataTransfer });

      expect(
        screen.getByLabelText(/drop msi files/i),
      ).toBeInTheDocument();

      fireEvent.dragLeave(aside, { dataTransfer });

      expect(
        screen.queryByLabelText(/drop msi files/i),
      ).not.toBeInTheDocument();
    });

    it("attaches files dropped onto the panel", async () => {
      await openPanel();
      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }

      const file = makeMsiFile("dropped.msi", "Dropped Pattern");
      const dataTransfer = {
        types: ["Files"],
        files: [file],
      };

      fireEvent.dragEnter(aside, { dataTransfer });
      fireEvent.drop(aside, { dataTransfer });

      await waitFor(() => {
        expect(screen.getByText(/dropped\.msi/i)).toBeInTheDocument();
      });
      expect(screen.getByText(/dropped pattern/i)).toBeInTheDocument();
    });
  });

  describe("resize", () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it("renders a resize handle when the panel is open", async () => {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      expect(
        screen.getByRole("separator", { name: /resize chat panel/i }),
      ).toBeInTheDocument();
    });

    it("does not render a resize handle when the panel is closed", () => {
      renderChatPanel();

      expect(
        screen.queryByRole("separator", { name: /resize chat panel/i }),
      ).not.toBeInTheDocument();
    });

    it("changes the panel width when the handle is dragged", async () => {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }
      const initialWidth = parseInt(aside.style.width, 10);

      const handle = screen.getByRole("separator", {
        name: /resize chat panel/i,
      });

      // Drag the handle 100px to the left → panel should grow by 100px
      fireEvent.pointerDown(handle, { clientX: 500 });
      fireEvent.pointerMove(window, { clientX: 400 });
      fireEvent.pointerUp(window);

      const newWidth = parseInt(aside.style.width, 10);
      expect(newWidth).toBe(initialWidth + 100);
    });

    it("clamps the panel width to the minimum", async () => {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }

      const handle = screen.getByRole("separator", {
        name: /resize chat panel/i,
      });

      // Drag far to the right → panel should clamp at the min width
      fireEvent.pointerDown(handle, { clientX: 500 });
      fireEvent.pointerMove(window, { clientX: 5000 });
      fireEvent.pointerUp(window);

      expect(parseInt(aside.style.width, 10)).toBe(320);
    });

    it("clamps the panel width to the maximum", async () => {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }

      const handle = screen.getByRole("separator", {
        name: /resize chat panel/i,
      });

      // Drag far to the left → panel should clamp at the max width
      fireEvent.pointerDown(handle, { clientX: 500 });
      fireEvent.pointerMove(window, { clientX: -10000 });
      fireEvent.pointerUp(window);

      expect(parseInt(aside.style.width, 10)).toBe(1000);
    });

    it("persists the panel width to localStorage", async () => {
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const handle = screen.getByRole("separator", {
        name: /resize chat panel/i,
      });

      fireEvent.pointerDown(handle, { clientX: 500 });
      fireEvent.pointerMove(window, { clientX: 450 });
      fireEvent.pointerUp(window);

      expect(window.localStorage.getItem("chat-panel-width")).toBe("450");
    });

    it("restores the panel width from localStorage on mount", async () => {
      window.localStorage.setItem("chat-panel-width", "600");
      const user = userEvent.setup();
      renderChatPanel();
      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const aside = document.querySelector("aside");
      if (!aside) {
        throw new Error("aside not found");
      }

      expect(aside.style.width).toBe("600px");
    });
  });

  describe("chat-driven filtering", () => {
    it("does not call applyFilters when message has no tokens", async () => {
      const applyFilters = vi.fn();
      const user = userEvent.setup();
      renderChatPanelWithFilters(applyFilters);

      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const editor = screen.getByRole("textbox", { name: /chat message/i });
      await user.type(editor, "hello{Shift>}{Enter}{/Shift}");

      await waitFor(() => {
        expect(editor).toHaveTextContent("");
      });

      expect(applyFilters).not.toHaveBeenCalled();
    });

    it("shows confirmation message when filter-only tokens are sent", async () => {
      const applyFilters = vi.fn();
      const user = userEvent.setup();
      renderChatPanelWithFilters(applyFilters);

      await user.click(screen.getByRole("button", { name: /open chat/i }));

      // Insert a token span directly into the contentEditable
      const editor = screen.getByRole("textbox", { name: /chat message/i });
      const tokenSpan = document.createElement("span");
      tokenSpan.contentEditable = "false";
      tokenSpan.dataset.tokenId = "tok-1";
      tokenSpan.dataset.fieldTypeId = "diagram-type";
      tokenSpan.dataset.tokenValue = "ADI";
      tokenSpan.dataset.tokenLabel = "Diagram Type: ADI";
      tokenSpan.textContent = "Diagram Type: ADI";
      editor.appendChild(tokenSpan);

      // Trigger input event so segments are re-extracted
      editor.dispatchEvent(new Event("input", { bubbles: true }));

      // Send with Shift+Enter
      await user.click(editor);
      await user.keyboard("{Shift>}{Enter}{/Shift}");

      await waitFor(() => {
        expect(applyFilters).toHaveBeenCalledWith([
          {
            columnId: "diagramType",
            value: "ADI",
            label: "Diagram Type: ADI",
          },
        ]);
      });

      // Should show confirmation message
      await waitFor(() => {
        expect(
          screen.getByText(/applied filters: diagram type: adi/i),
        ).toBeInTheDocument();
      });
    });

    it("applies filters AND sends to AI when message has text + tokens", async () => {
      const applyFilters = vi.fn();
      const user = userEvent.setup();
      renderChatPanelWithFilters(applyFilters);

      await user.click(screen.getByRole("button", { name: /open chat/i }));

      const editor = screen.getByRole("textbox", { name: /chat message/i });

      // Type some text first
      await user.type(editor, "show me patterns ");

      // Insert a token span
      const tokenSpan = document.createElement("span");
      tokenSpan.contentEditable = "false";
      tokenSpan.dataset.tokenId = "tok-1";
      tokenSpan.dataset.fieldTypeId = "diagram-type";
      tokenSpan.dataset.tokenValue = "ADI";
      tokenSpan.dataset.tokenLabel = "Diagram Type: ADI";
      tokenSpan.textContent = "Diagram Type: ADI";
      editor.appendChild(tokenSpan);

      // Trigger input event
      editor.dispatchEvent(new Event("input", { bubbles: true }));

      // Send
      await user.click(editor);
      await user.keyboard("{Shift>}{Enter}{/Shift}");

      // Filters applied from tokens
      await waitFor(() => {
        expect(applyFilters).toHaveBeenCalledWith([
          {
            columnId: "diagramType",
            value: "ADI",
            label: "Diagram Type: ADI",
          },
        ]);
      });

      // Confirmation message shown
      await waitFor(() => {
        expect(
          screen.getByText(/applied filters: diagram type: adi/i),
        ).toBeInTheDocument();
      });
    });
  });
});
