/**
 * Pure DOM helpers for the contentEditable-based TokenInput.
 *
 * The contentEditable div contains a mix of:
 *   - Text nodes (plain text the user typed)
 *   - <span contentEditable="false" data-token-id="..."> (token spans)
 *
 * These helpers bridge between the DOM representation and the
 * PromptSegment[] data model:
 *
 *   DOM → Model:  extractSegments()     walks childNodes → PromptSegment[]
 *   Model → DOM:  renderSegments()      rebuilds innerHTML from PromptSegment[]
 *   Mutations:    insertTokenAtPosition() / removeTextRange()
 */
import type { PromptSegment, Token } from "../types";

// ─── DOM → Model ─────────────────────────────────────────────────────

/**
 * Walk the direct child nodes of the contentEditable container and
 * build a PromptSegment[].
 *
 * - Text nodes → { type: "text" }
 * - Elements with data-token-id → { type: "token" } (these are the
 *   atomic <span contentEditable="false"> spans we insert)
 * - Other elements (e.g. <br>, <div> inserted by the browser) →
 *   their textContent is extracted as a text segment
 */
export function extractSegments(container: HTMLElement): PromptSegment[] {
  const segments: PromptSegment[] = [];

  for (const node of container.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? "";
      if (text.length > 0) {
        segments.push({ type: "text", value: text });
      }
    } else if (node instanceof HTMLElement && node.dataset.tokenId) {
      // This is one of our token spans — reconstruct the Token from data-* attrs
      const token: Token = {
        id: node.dataset.tokenId,
        fieldTypeId: node.dataset.fieldTypeId ?? "",
        value: node.dataset.tokenValue ?? "",
        label: node.dataset.tokenLabel ?? "",
      };
      segments.push({ type: "token", token });
    } else if (node instanceof HTMLElement) {
      // Browser-generated elements (<br>, <div> from Enter key, etc.)
      const text = node.textContent;
      if (text.length > 0) {
        segments.push({ type: "text", value: text });
      }
    }
  }

  return segments;
}

// ─── Cursor Position ─────────────────────────────────────────────────

/**
 * Get the full textContent of the container and the cursor's character
 * offset within that text.
 *
 * The browser's Selection API gives us a (node, offset) pair, but we
 * need a single integer offset into the flattened textContent string
 * (because that's what detectTrigger expects).
 *
 * Falls back to cursor-at-end when Selection API is unavailable (JSDOM).
 */
export function getTextAndCursor(container: HTMLElement): {
  text: string;
  cursorOffset: number;
} {
  const text = container.textContent;
  const selection = window.getSelection();

  // No selection available (e.g. JSDOM) — assume cursor at end
  if (!selection || selection.rangeCount === 0) {
    return { text, cursorOffset: text.length };
  }

  // Selection exists but isn't inside our container — assume cursor at end
  const range = selection.getRangeAt(0);
  if (!container.contains(range.startContainer)) {
    return { text, cursorOffset: text.length };
  }

  // Convert the DOM (node, offset) cursor into a flat character offset
  const cursorOffset = computeOffset(container, range.startContainer, range.startOffset);
  return { text, cursorOffset };
}

/**
 * Depth-first walk of the container's DOM tree, accumulating character
 * lengths until we reach the target node.  Returns the total character
 * offset at the cursor position.
 *
 * The Selection API represents the cursor as:
 *   - targetNode: the DOM node containing the cursor
 *   - targetOffset: for text nodes, the character index within the node;
 *                   for element nodes, the child index
 */
function computeOffset(
  container: HTMLElement,
  targetNode: Node,
  targetOffset: number,
): number {
  let offset = 0;

  function walk(node: Node): boolean {
    if (node === targetNode) {
      if (node.nodeType === Node.TEXT_NODE) {
        // Cursor is inside a text node — add characters up to the cursor
        offset += targetOffset;
      } else {
        // Cursor is at an element boundary — count full text of children
        // up to the child index (targetOffset)
        for (let i = 0; i < targetOffset && i < node.childNodes.length; i++) {
          const child = node.childNodes[i];
          if (child) {
            offset += (child.textContent ?? "").length;
          }
        }
      }
      return true; // Found the target — stop walking
    }

    if (node.nodeType === Node.TEXT_NODE) {
      // Haven't reached the target yet — count this text node's full length
      offset += (node.textContent ?? "").length;
      return false;
    }

    // Recurse into child nodes
    for (const child of node.childNodes) {
      if (walk(child)) {
        return true;
      }
    }

    return false;
  }

  walk(container);
  return offset;
}

// ─── Shared Helpers ──────────────────────────────────────────────────

/**
 * Create an atomic token <span> for insertion into the contentEditable.
 *
 * `contentEditable="false"` makes the span behave as a single unit —
 * Backspace deletes the whole thing, cursor jumps around it.
 * Token data is stored in `data-*` attributes so `extractSegments()`
 * can reconstruct the Token from the DOM.
 */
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

/**
 * Place the browser cursor at a character offset within a container.
 *
 * Walks direct child nodes (text nodes and element nodes), accumulating
 * character lengths until the target offset falls within a text node.
 * Then sets the Selection to that (node, offset) pair.
 *
 * No-ops gracefully when the Selection API is unavailable (JSDOM).
 */
function setCursorAtOffset(container: HTMLElement, charOffset: number): void {
  const selection = window.getSelection();
  if (!selection || container.childNodes.length === 0) {
    return;
  }

  let remaining = charOffset;
  for (const node of container.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = (node.textContent ?? "").length;
      if (remaining <= len) {
        const range = document.createRange();
        range.setStart(node, remaining);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        return;
      }
      remaining -= len;
    } else {
      remaining -= (node.textContent ?? "").length;
    }
  }
}

// ─── Model → DOM ─────────────────────────────────────────────────────

/**
 * Replace the entire content of the contentEditable container with
 * the given segments.  Used for model→DOM sync when segments change
 * externally (e.g. after send clears the input).
 *
 * Text segments → text nodes
 * Token segments → <span contentEditable="false" data-token-id="..." ...>
 */
export function renderSegments(
  container: HTMLElement,
  segments: PromptSegment[],
): void {
  container.innerHTML = "";

  for (const seg of segments) {
    if (seg.type === "text") {
      container.appendChild(document.createTextNode(seg.value));
    } else {
      container.appendChild(createTokenSpan(seg.token));
    }
  }
}

// ─── Mutations ───────────────────────────────────────────────────────

/**
 * Remove a character range from the contentEditable, preserving token
 * spans that fall outside the range.
 *
 * Used when the user selects a field type from the dropdown:
 *   1. User typed "Compare @ant" → dropdown shows "Antenna Pattern"
 *   2. User selects it → we need to remove "@ant" (startOffset..endOffset)
 *   3. The dropdown transitions to value-select phase
 *
 * This function:
 *   - Walks existing segments, keeping those outside [start, end)
 *   - Trims text segments that partially overlap the range
 *   - Drops token segments that fall inside the range
 *   - Re-renders the container and places the cursor at the removal point
 */
export function removeTextRange(
  container: HTMLElement,
  startOffset: number,
  endOffset: number,
): PromptSegment[] {
  const text = container.textContent;
  const before = text.slice(0, startOffset);

  // Walk existing segments and rebuild, excluding the deleted range
  const existingSegments = extractSegments(container);
  const newSegments: PromptSegment[] = [];
  let charCount = 0;

  for (const seg of existingSegments) {
    const segLength =
      seg.type === "text" ? seg.value.length : seg.token.label.length;
    const segEnd = charCount + segLength;

    if (segEnd <= startOffset || charCount >= endOffset) {
      // Segment is entirely outside the removal range — keep it
      newSegments.push(seg);
    } else if (seg.type === "text") {
      // Text segment overlaps the range — keep the parts outside
      const keepBefore = seg.value.slice(
        0,
        Math.max(0, startOffset - charCount),
      );
      const keepAfter = seg.value.slice(
        Math.max(0, endOffset - charCount),
      );
      const trimmed = keepBefore + keepAfter;
      if (trimmed.length > 0) {
        newSegments.push({ type: "text", value: trimmed });
      }
    }
    // Token segments that fall inside the range are silently dropped

    charCount = segEnd;
  }

  renderSegments(container, newSegments);
  setCursorAtOffset(container, before.length);

  return newSegments;
}

/**
 * Insert a token span into the contentEditable, replacing a text range.
 *
 * Used when the user picks a value from the dropdown:
 *   1. The "@query" text was already removed by handleTypeSelect
 *   2. The user may have typed filter text (e.g. "K742") during value-select
 *   3. This function replaces text[triggerIndex..cursorOffset] with the token span
 *
 * The resulting DOM looks like:
 *   [text before] [<span contentEditable="false">K742215</span>] [space + text after]
 *
 * A trailing space is always added so the cursor has somewhere to land
 * after the token — without it the cursor would be stuck against the
 * non-editable span.
 */
export function insertTokenAtPosition(
  container: HTMLElement,
  triggerIndex: number,
  cursorOffset: number,
  token: Token,
): PromptSegment[] {
  // Walk existing segments, preserving any token chips that fall OUTSIDE
  // the [triggerIndex, cursorOffset) range. We can't use textContent here:
  // that would flatten existing token spans into plain text and we'd lose
  // their data-* attrs when re-rendering.
  const existingSegments = extractSegments(container);
  const newSegments: PromptSegment[] = [];
  let inserted = false;
  let charCount = 0;

  function insertHere() {
    if (inserted) {
      return;
    }
    newSegments.push({ type: "token", token });
    // Trailing space so the cursor has somewhere to land after the chip
    newSegments.push({ type: "text", value: " " });
    inserted = true;
  }

  for (const seg of existingSegments) {
    const segLength =
      seg.type === "text" ? seg.value.length : seg.token.label.length;
    const segEnd = charCount + segLength;

    if (segEnd <= triggerIndex) {
      // Entirely before the insert point — keep as-is
      newSegments.push(seg);
    } else if (charCount >= cursorOffset) {
      // Entirely after the insert point — make sure we've inserted, then keep
      insertHere();
      newSegments.push(seg);
    } else if (seg.type === "text") {
      // Text segment overlaps the range — split around the insertion
      const keepBefore = seg.value.slice(
        0,
        Math.max(0, triggerIndex - charCount),
      );
      if (keepBefore.length > 0) {
        newSegments.push({ type: "text", value: keepBefore });
      }
      insertHere();
      const keepAfter = seg.value.slice(
        Math.max(0, cursorOffset - charCount),
      );
      if (keepAfter.length > 0) {
        newSegments.push({ type: "text", value: keepAfter });
      }
    }
    // Token segments that fall inside the range are silently dropped.

    charCount = segEnd;
  }

  // If the insert point was past every existing segment, append at the end
  insertHere();

  renderSegments(container, newSegments);

  // Place the cursor right after the inserted token + its trailing space
  let cursorPos = 0;
  for (const seg of newSegments) {
    if (seg.type === "token" && seg.token.id === token.id) {
      cursorPos += seg.token.label.length + 1;
      break;
    }
    cursorPos +=
      seg.type === "text" ? seg.value.length : seg.token.label.length;
  }
  setCursorAtOffset(container, cursorPos);

  return newSegments;
}
