import {
  extractSegments,
  getTextAndCursor,
  insertTokenAtPosition,
  renderSegments,
} from "../utils/contenteditable";
import type { PromptSegment, Token } from "../types";

function createContainer(): HTMLDivElement {
  const div = document.createElement("div");
  div.contentEditable = "true";
  document.body.appendChild(div);
  return div;
}

function createTokenSpan(token: Token): HTMLSpanElement {
  const span = document.createElement("span");
  span.contentEditable = "false";
  span.dataset.tokenId = token.id;
  span.dataset.fieldTypeId = token.fieldTypeId;
  span.dataset.tokenValue = token.value;
  span.dataset.tokenLabel = token.label;
  span.textContent = token.label;
  return span;
}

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

afterEach(() => {
  document.body.innerHTML = "";
});

describe("extractSegments", () => {
  it("returns empty array for empty container", () => {
    const container = createContainer();
    expect(extractSegments(container)).toEqual([]);
  });

  it("extracts a single text node", () => {
    const container = createContainer();
    container.textContent = "hello world";
    expect(extractSegments(container)).toEqual([
      { type: "text", value: "hello world" },
    ]);
  });

  it("extracts a single token span", () => {
    const container = createContainer();
    container.appendChild(createTokenSpan(TOKEN_A));
    expect(extractSegments(container)).toEqual([
      { type: "token", token: TOKEN_A },
    ]);
  });

  it("extracts mixed text and token nodes", () => {
    const container = createContainer();
    container.appendChild(document.createTextNode("Compare "));
    container.appendChild(createTokenSpan(TOKEN_A));
    container.appendChild(document.createTextNode(" and "));
    container.appendChild(createTokenSpan(TOKEN_B));

    expect(extractSegments(container)).toEqual([
      { type: "text", value: "Compare " },
      { type: "token", token: TOKEN_A },
      { type: "text", value: " and " },
      { type: "token", token: TOKEN_B },
    ]);
  });

  it("skips empty text nodes", () => {
    const container = createContainer();
    container.appendChild(document.createTextNode(""));
    container.appendChild(createTokenSpan(TOKEN_A));
    container.appendChild(document.createTextNode(""));

    expect(extractSegments(container)).toEqual([
      { type: "token", token: TOKEN_A },
    ]);
  });

  it("handles nested elements by extracting text", () => {
    const container = createContainer();
    const br = document.createElement("br");
    container.appendChild(document.createTextNode("hello"));
    container.appendChild(br);
    container.appendChild(document.createTextNode("world"));

    const segments = extractSegments(container);
    // BR and other non-token elements are treated as text
    expect(segments).toEqual([
      { type: "text", value: "hello" },
      { type: "text", value: "world" },
    ]);
  });
});

describe("getTextAndCursor", () => {
  it("returns text content and cursor at end when no selection", () => {
    const container = createContainer();
    container.textContent = "hello";
    const result = getTextAndCursor(container);
    expect(result.text).toBe("hello");
    // Without real selection, cursor defaults to end
    expect(result.cursorOffset).toBe(5);
  });

  it("returns empty text for empty container", () => {
    const container = createContainer();
    const result = getTextAndCursor(container);
    expect(result.text).toBe("");
    expect(result.cursorOffset).toBe(0);
  });

  it("flattens token spans into text content", () => {
    const container = createContainer();
    container.appendChild(document.createTextNode("Compare "));
    container.appendChild(createTokenSpan(TOKEN_A));
    container.appendChild(document.createTextNode(" end"));
    const result = getTextAndCursor(container);
    expect(result.text).toBe("Compare K742215 end");
  });
});

describe("renderSegments", () => {
  it("renders text-only segments", () => {
    const container = createContainer();
    const segments: PromptSegment[] = [
      { type: "text", value: "hello world" },
    ];
    renderSegments(container, segments);
    expect(container.textContent).toBe("hello world");
    expect(container.childNodes).toHaveLength(1);
    expect(container.childNodes[0]?.nodeType).toBe(Node.TEXT_NODE);
  });

  it("renders token segments as spans", () => {
    const container = createContainer();
    const segments: PromptSegment[] = [
      { type: "token", token: TOKEN_A },
    ];
    renderSegments(container, segments);
    const span = container.querySelector("span");
    expect(span).not.toBeNull();
    expect(span?.contentEditable).toBe("false");
    expect(span?.dataset.tokenId).toBe("tok-1");
    expect(span?.textContent).toBe("K742215");
  });

  it("renders mixed segments in order", () => {
    const container = createContainer();
    const segments: PromptSegment[] = [
      { type: "text", value: "Compare " },
      { type: "token", token: TOKEN_A },
      { type: "text", value: " and " },
      { type: "token", token: TOKEN_B },
    ];
    renderSegments(container, segments);
    expect(container.textContent).toBe("Compare K742215 and K742216");
    expect(container.childNodes).toHaveLength(4);
  });

  it("clears previous content", () => {
    const container = createContainer();
    container.textContent = "old content";
    renderSegments(container, [{ type: "text", value: "new content" }]);
    expect(container.textContent).toBe("new content");
  });

  it("renders empty segments as empty container", () => {
    const container = createContainer();
    container.textContent = "old content";
    renderSegments(container, []);
    expect(container.textContent).toBe("");
    expect(container.childNodes).toHaveLength(0);
  });
});

describe("insertTokenAtPosition", () => {
  const NEW_TOKEN: Token = {
    id: "tok-new",
    fieldTypeId: "antenna-pattern",
    value: "K800100",
    label: "K800100",
  };

  it("inserts a token into an empty container", () => {
    const container = createContainer();

    const segments = insertTokenAtPosition(container, 0, 0, NEW_TOKEN);

    expect(segments).toEqual([
      { type: "token", token: NEW_TOKEN },
      { type: "text", value: " " },
    ]);
    expect(container.querySelector("[data-token-id]")).not.toBeNull();
  });

  it("inserts a token between two text segments", () => {
    const container = createContainer();
    container.appendChild(document.createTextNode("Compare "));

    // triggerIndex = 8 (end of "Compare "), cursorOffset = 8 (no @query yet)
    const segments = insertTokenAtPosition(container, 8, 8, NEW_TOKEN);

    expect(segments).toEqual([
      { type: "text", value: "Compare " },
      { type: "token", token: NEW_TOKEN },
      { type: "text", value: " " },
    ]);
  });

  it("preserves an existing token chip when inserting a second token", () => {
    // Reproduces the bug: insertTokenAtPosition used to flatten textContent
    // and innerHTML="", which destroyed any existing token chip and reinserted
    // its label as plain text. Both tokens must remain real token segments.
    const container = createContainer();
    container.appendChild(document.createTextNode("Compare "));
    container.appendChild(createTokenSpan(TOKEN_A));
    container.appendChild(document.createTextNode(" and "));

    // textContent is now: "Compare K742215 and " (length 20)
    // Insert a second token at position 20 (end of " and ")
    const segments = insertTokenAtPosition(container, 20, 20, NEW_TOKEN);

    // Both tokens must survive as token segments
    const tokenSegments = segments.filter((s) => s.type === "token");
    expect(tokenSegments).toHaveLength(2);
    expect(tokenSegments[0]).toEqual({ type: "token", token: TOKEN_A });
    expect(tokenSegments[1]).toEqual({ type: "token", token: NEW_TOKEN });

    // The DOM should have two real chip spans, not flattened text
    const chipNodes = container.querySelectorAll("[data-token-id]");
    expect(chipNodes).toHaveLength(2);
    expect(container.textContent).toBe("Compare K742215 and K800100 ");
  });

  it("preserves an existing token when typed query text precedes the new token", () => {
    // User flow: chip "K742215" already in editor + " and " + typed "K80"
    // Now they pick "K800100" → token replaces "K80" but K742215 stays.
    const container = createContainer();
    container.appendChild(document.createTextNode("Compare "));
    container.appendChild(createTokenSpan(TOKEN_A));
    container.appendChild(document.createTextNode(" and K80"));

    // textContent: "Compare K742215 and K80" (length 23)
    // valueSelectInsert was at position 20 (the start of "K80"), cursor at 23
    const segments = insertTokenAtPosition(container, 20, 23, NEW_TOKEN);

    // Expect: text("Compare ") + token(K742215) + text(" and ") + token(K800100) + text(" ")
    const tokenSegments = segments.filter((s) => s.type === "token");
    expect(tokenSegments).toHaveLength(2);
    expect(tokenSegments[0]).toEqual({ type: "token", token: TOKEN_A });
    expect(tokenSegments[1]).toEqual({ type: "token", token: NEW_TOKEN });

    // The "K80" the user was typing should be gone (replaced by the chip)
    expect(container.textContent).toBe("Compare K742215 and K800100 ");
    expect(container.querySelectorAll("[data-token-id]")).toHaveLength(2);
  });
});
