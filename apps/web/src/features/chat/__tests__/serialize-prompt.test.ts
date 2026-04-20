import { serializePrompt } from "../serialize-prompt";
import type { PromptSegment, Token } from "../types";

const TOKEN_A: Token = {
  id: "tok-1",
  fieldTypeId: "antenna-pattern",
  value: "K742215",
  label: "K742215",
};

const TOKEN_B: Token = {
  id: "tok-2",
  fieldTypeId: "antenna-pattern",
  value: "K742216",
  label: "K742216",
};

describe("serializePrompt", () => {
  it("returns empty text and no tokens for empty segments", () => {
    const result = serializePrompt([]);
    expect(result).toEqual({ text: "", tokens: [] });
  });

  it("returns plain text for text-only segments", () => {
    const segments: PromptSegment[] = [
      { type: "text", value: "hello world" },
    ];
    const result = serializePrompt(segments);
    expect(result).toEqual({ text: "hello world", tokens: [] });
  });

  it("serializes a single token segment", () => {
    const segments: PromptSegment[] = [{ type: "token", token: TOKEN_A }];
    const result = serializePrompt(segments);
    expect(result).toEqual({
      text: "[K742215]",
      tokens: [TOKEN_A],
    });
  });

  it("serializes mixed text and tokens", () => {
    const segments: PromptSegment[] = [
      { type: "text", value: "Compare " },
      { type: "token", token: TOKEN_A },
      { type: "text", value: " and " },
      { type: "token", token: TOKEN_B },
    ];
    const result = serializePrompt(segments);
    expect(result).toEqual({
      text: "Compare [K742215] and [K742216]",
      tokens: [TOKEN_A, TOKEN_B],
    });
  });

  it("concatenates adjacent text segments", () => {
    const segments: PromptSegment[] = [
      { type: "text", value: "hello " },
      { type: "text", value: "world" },
    ];
    const result = serializePrompt(segments);
    expect(result).toEqual({ text: "hello world", tokens: [] });
  });
});
