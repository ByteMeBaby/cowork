import { render, screen, userEvent } from "~/test/render";
import { ChatButton } from "../components/chat-button";

describe("ChatButton", () => {
  it("renders a button to open chat", () => {
    render(<ChatButton />);

    expect(
      screen.getByRole("button", { name: /open chat/i }),
    ).toBeInTheDocument();
  });

  it("does not show the textarea when collapsed", () => {
    render(<ChatButton />);

    expect(
      screen.queryByRole("textbox", { name: /chat message/i }),
    ).not.toBeInTheDocument();
  });

  it("shows the textarea when the button is clicked", async () => {
    const user = userEvent.setup();
    render(<ChatButton />);

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByRole("textbox", { name: /chat message/i }),
    ).toBeInTheDocument();
  });

  it("shows a close button when open", async () => {
    const user = userEvent.setup();
    render(<ChatButton />);

    await user.click(screen.getByRole("button", { name: /open chat/i }));

    expect(
      screen.getByRole("button", { name: /close chat/i }),
    ).toBeInTheDocument();
  });

  it("hides the textarea when close button is clicked", async () => {
    const user = userEvent.setup();
    render(<ChatButton />);

    await user.click(screen.getByRole("button", { name: /open chat/i }));
    await user.click(screen.getByRole("button", { name: /close chat/i }));

    expect(
      screen.queryByRole("textbox", { name: /chat message/i }),
    ).not.toBeInTheDocument();
  });

  it("clears the textarea text when closed and reopened", async () => {
    const user = userEvent.setup();
    render(<ChatButton />);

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
});
