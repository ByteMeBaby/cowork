import { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { detectTrigger } from "../hooks/use-trigger-detection";
import { hasContent } from "../serialize-prompt";
import {
  extractSegments,
  getTextAndCursor,
  insertTokenAtPosition,
  removeTextRange,
  renderSegments,
} from "../utils/contenteditable";
import { TokenDropdown } from "./token-dropdown";
import type {
  DropdownPhase,
  PromptSegment,
  SelectOption,
  TokenFieldType,
  TokenInputProps,
} from "../types";

/**
 * Inline prompt editor with contentEditable and token insertion.
 *
 * This is the core input component. It renders a `<div contentEditable>`
 * where the user can type free text and insert structured tokens inline.
 * Tokens appear as styled, non-editable `<span>` elements within the
 * text flow (e.g. "Compare [K742215] and [K742216]").
 *
 * ## Data flow
 *
 * The component is controlled via `segments` / `onSegmentsChange`:
 *
 *  1. **User types** → `handleInput` fires → `extractSegments(DOM)` reads
 *     all child nodes and builds a `PromptSegment[]` → calls `onSegmentsChange`
 *  2. **Parent updates segments externally** (e.g. reset) → the `useEffect`
 *     detects the mismatch and calls `renderSegments(DOM, segments)` to
 *     re-render the DOM from the model
 *
 * ## Token insertion flow
 *
 *  1. User types `@` → `detectTrigger` returns a "mention" trigger
 *  2. Dropdown opens in **type-select** phase (field type picker)
 *  3. User picks a field type → `handleTypeSelect` removes the `@query`
 *     text from the editor and transitions to **value-select** phase
 *  4. User types to filter → dropdown updates with matching options
 *  5. User picks a value → `handleValueSelect` inserts a token `<span>`
 *     at the cursor position and closes the dropdown
 *
 * ## Keyboard shortcuts
 *
 *  - **Shift+Enter**: send the message
 *  - **Enter**: newline
 *  - **Arrow Up/Down**: navigate dropdown options
 *  - **Enter/Tab** (when dropdown open): select highlighted option
 *  - **Escape**: close dropdown
 *  - **Tab** (when dropdown closed): prevented (no focus escape)
 */
export function TokenInput({
  segments,
  onSegmentsChange,
  onSend,
  fieldTypes,
  placeholder = "Type a message...",
  label = "Chat message",
  className,
  autoFocus,
  renderActions,
  renderLeading,
  forceSendable,
}: TokenInputProps) {
  // ── Refs ────────────────────────────────────────────────────────
  const editorRef = useRef<HTMLDivElement>(null);

  // Ref callback: stores the node and auto-focuses on mount
  function editorRefCallback(node: HTMLDivElement | null) {
    editorRef.current = node;
    if (node && autoFocus) {
      node.focus();
    }
  }

  // ── Dropdown state ──────────────────────────────────────────────
  // The dropdown is a state machine: closed → type-select → value-select
  const [dropdownPhase, setDropdownPhase] = useState<DropdownPhase>({
    phase: "closed",
  });
  // Which item in the dropdown list is highlighted (for keyboard nav)
  const [highlightIndex, setHighlightIndex] = useState(0);

  // ── Tracking refs (not in state because they don't affect rendering) ──
  // True after Escape or value-select — prevents the @trigger from
  // immediately re-opening the dropdown on the next input event
  const escapedRef = useRef(false);
  // Character offset of the `@` trigger in the editor's textContent
  const triggerIndexRef = useRef(-1);
  // Current cursor position (character offset in textContent)
  const cursorOffsetRef = useRef(0);
  // True during IME composition (CJK input) — suppresses input handling
  const isComposingRef = useRef(false);
  // Last segments we rendered to the DOM — used to detect external changes
  const lastRenderedSegmentsRef = useRef<PromptSegment[]>([]);
  // For async-select: stores the latest search results so keyboard
  // Enter/Tab/Arrow keys can navigate the highlighted item.
  // Must be state, not a ref — the keyboard handler reads `filteredOptions`
  // from a render closure, so the parent must re-render when results arrive.
  const [asyncResults, setAsyncResults] = useState<SelectOption[]>([]);
  // When transitioning type-select → value-select, we record where the
  // @query was removed from. This is the character offset where the
  // token will be inserted when the user picks a value.
  const valueSelectInsertRef = useRef(-1);

  // Derived: can we send the message? (non-empty segments OR caller override)
  const canSend = hasContent(segments) || forceSendable === true;

  // ── External segments sync ──────────────────────────────────────
  // When the parent changes `segments` (e.g. clearing after send),
  // re-render the DOM to match the new model.
  useEffect(() => {
    if (editorRef.current && segments !== lastRenderedSegmentsRef.current) {
      const currentSegments = extractSegments(editorRef.current);
      if (!segmentsEqual(currentSegments, segments)) {
        renderSegments(editorRef.current, segments);
        lastRenderedSegmentsRef.current = segments;
      }
    }
  }, [segments]);

  // ── Trigger detection ───────────────────────────────────────────
  // Checks the current text + cursor position for an @mention trigger
  // and opens/closes the type-select dropdown accordingly.
  function updateDropdownFromTrigger(text: string, cursor: number) {
    const trigger = detectTrigger(text, cursor);

    // If we just escaped (Escape key or value selection), don't reopen
    // the dropdown until the user moves away from the @mention context
    if (escapedRef.current) {
      if (trigger.type !== "mention") {
        escapedRef.current = false;
      }
      return;
    }

    if (trigger.type === "mention" && fieldTypes.length > 0) {
      triggerIndexRef.current = trigger.triggerIndex;
      cursorOffsetRef.current = cursor;
      // Only open type-select — don't overwrite value-select if already there
      if (dropdownPhase.phase !== "value-select") {
        setDropdownPhase({ phase: "type-select", query: trigger.query });
        setHighlightIndex(0);
      }
    } else if (dropdownPhase.phase === "type-select") {
      // User moved cursor away from @trigger — close the dropdown
      setDropdownPhase({ phase: "closed" });
      triggerIndexRef.current = -1;
    }
  }

  // ── Input handler ───────────────────────────────────────────────
  // Fires on every keystroke in the contentEditable. Extracts the
  // current DOM state as segments and updates trigger detection.
  function handleInput() {
    if (!editorRef.current || isComposingRef.current) {
      return;
    }

    // DOM → Model: walk child nodes and build PromptSegment[]
    const newSegments = extractSegments(editorRef.current);
    lastRenderedSegmentsRef.current = newSegments;
    onSegmentsChange(newSegments);

    // Get plain text + cursor offset for trigger detection
    const { text, cursorOffset } = getTextAndCursor(editorRef.current);
    cursorOffsetRef.current = cursorOffset;

    // In value-select phase, typing updates the search query
    // (text typed after the insertion point = the filter query)
    if (dropdownPhase.phase === "value-select") {
      const insertPoint = valueSelectInsertRef.current >= 0
        ? valueSelectInsertRef.current
        : 0;
      const queryText = text.slice(insertPoint, cursorOffset).trim();
      setDropdownPhase({
        ...dropdownPhase,
        query: queryText,
      });
      setHighlightIndex(0);
      return;
    }

    // In normal mode, check for @trigger
    updateDropdownFromTrigger(text, cursorOffset);
  }

  // ── Keyboard handler ────────────────────────────────────────────
  // Manages dropdown navigation (arrows, enter, tab, escape) and
  // send-on-Shift+Enter for the main input.
  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (dropdownPhase.phase === "type-select") {
      if (handleDropdownKeyDown(e, filteredTypes.length, (i) => {
        const selected = filteredTypes[i];
        if (selected) {
          handleTypeSelect(selected);
        }
      })) {
        return;
      }
    }

    if (dropdownPhase.phase === "value-select") {
      const { widgetType } = dropdownPhase.fieldType.widget;
      if (widgetType === "select" || widgetType === "async-select") {
        if (handleDropdownKeyDown(e, filteredOptions.length, (i) => {
          const selected = filteredOptions[i];
          if (selected) {
            handleValueSelect(selected.value, selected.label);
          }
        })) {
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeDropdown();
        return;
      }
    }

    // Trap Tab so focus stays in the editor
    if (e.key === "Tab") {
      e.preventDefault();
      return;
    }

    // Shift+Enter sends the message; plain Enter inserts a newline
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend(segments);
      }
    }
  }

  // Shared keyboard handler for dropdown list navigation.
  // Returns true if the event was consumed by the dropdown.
  function handleDropdownKeyDown(
    e: React.KeyboardEvent,
    count: number,
    onConfirm: (index: number) => void,
  ): boolean {
    if (e.key === "ArrowDown" && count > 0) {
      e.preventDefault();
      setHighlightIndex((prev) => (prev + 1) % count);
      return true;
    }
    if (e.key === "ArrowUp" && count > 0) {
      e.preventDefault();
      setHighlightIndex((prev) => (prev - 1 + count) % count);
      return true;
    }
    if ((e.key === "Enter" || e.key === "Tab") && count > 0) {
      e.preventDefault();
      onConfirm(highlightIndex);
      return true;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
      return true;
    }
    return false;
  }

  // ── Paste handler ───────────────────────────────────────────────
  // Strips HTML and inserts plain text only — prevents rich content
  // from being pasted into the contentEditable.
  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pastedText = e.clipboardData.getData("text/plain");
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(pastedText));
      range.collapse(false);
    }
  }

  // ── Derived filtered lists (computed once, read by keyboard handler) ──
  const filteredTypes =
    dropdownPhase.phase === "type-select"
      ? fieldTypes.filter(
          (ft) =>
            ft.label
              .toLowerCase()
              .includes(dropdownPhase.query.toLowerCase()) ||
            ft.id.toLowerCase().includes(dropdownPhase.query.toLowerCase()),
        )
      : [];

  const filteredOptions = getFilteredOptions(dropdownPhase, asyncResults);

  // ── Phase transition: type selected ─────────────────────────────
  // Called when the user picks a field type from the dropdown.
  // Removes the @query text from the editor and transitions to
  // the value-select phase.
  function handleTypeSelect(fieldType: TokenFieldType) {
    // Remember where the @ was — this is where the token will go later
    const insertPoint = triggerIndexRef.current >= 0 ? triggerIndexRef.current : 0;
    valueSelectInsertRef.current = insertPoint;

    // Remove the "@query" text from the editor (e.g. "@antenna" gets deleted)
    if (editorRef.current && triggerIndexRef.current >= 0) {
      const newSegments = removeTextRange(
        editorRef.current,
        triggerIndexRef.current,
        cursorOffsetRef.current,
      );
      lastRenderedSegmentsRef.current = newSegments;
      onSegmentsChange(newSegments);
    }

    // Transition to value-select phase with the chosen field type
    setDropdownPhase({ phase: "value-select", fieldType, query: "" });
    setHighlightIndex(0);
    setAsyncResults([]);

    // Re-focus after React re-render
    setTimeout(() => {
      editorRef.current?.focus();
    }, 0);
  }

  // ── Phase transition: value selected ────────────────────────────
  // Called when the user picks a value from the widget dropdown.
  // Inserts a styled token <span> into the editor at the cursor
  // position and closes the dropdown.
  function handleValueSelect(value: string, selectedLabel: string) {
    if (!editorRef.current) {
      return;
    }

    // Build the token object
    const fieldType =
      dropdownPhase.phase === "value-select"
        ? dropdownPhase.fieldType
        : undefined;
    const displayLabel =
      fieldType?.showLabelInToken
        ? `${fieldType.label}: ${selectedLabel}`
        : selectedLabel;
    const newToken = {
      id: crypto.randomUUID(),
      fieldTypeId: fieldType?.id ?? "",
      value,
      label: displayLabel,
    };

    // Calculate insertion range:
    // From: where the @query was removed (saved earlier in handleTypeSelect)
    // To: current cursor position (user may have typed filter text)
    const { text, cursorOffset } = getTextAndCursor(editorRef.current);
    const insertFrom = valueSelectInsertRef.current >= 0
      ? valueSelectInsertRef.current
      : 0;
    const insertTo = cursorOffset > 0 ? cursorOffset : text.length;

    // Insert the token span into the DOM and get updated segments
    const newSegments = insertTokenAtPosition(
      editorRef.current,
      insertFrom,
      insertTo,
      newToken,
    );

    lastRenderedSegmentsRef.current = newSegments;
    onSegmentsChange(newSegments);

    // Reset dropdown state
    escapedRef.current = true;
    setDropdownPhase({ phase: "closed" });
    setHighlightIndex(0);
    triggerIndexRef.current = -1;
    valueSelectInsertRef.current = -1;
    setAsyncResults([]);

    // Re-focus so the user can keep typing
    setTimeout(() => {
      editorRef.current?.focus();
    }, 0);
  }

  // ── Close dropdown without selecting ────────────────────────────
  function closeDropdown() {
    escapedRef.current = true;
    setDropdownPhase({ phase: "closed" });
    setHighlightIndex(0);
    triggerIndexRef.current = -1;
    valueSelectInsertRef.current = -1;
    setAsyncResults([]);
  }

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div className={cn("relative", className)}>
      {/* Dropdown — positioned above the input via absolute + bottom-full */}
      <TokenDropdown
        phase={dropdownPhase}
        fieldTypes={fieldTypes}
        highlightIndex={highlightIndex}
        onTypeSelect={handleTypeSelect}
        onValueSelect={handleValueSelect}
        onClose={closeDropdown}
        onAsyncResultsChange={setAsyncResults}
      />

      {/* Main input container with focus ring */}
      <div
        className={cn(
          "border-input bg-background rounded-xl border shadow-sm",
          "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3",
          "transition-[color,box-shadow]",
        )}
      >
        {/* Editor row: contentEditable + send button */}
        <div className="flex items-center gap-2 px-3 py-2.5">
          {renderLeading?.()}
          {/*
           * The contentEditable div — this is where the user types.
           * Contains a mix of text nodes and token <span> elements.
           * The `empty:before:` classes show the placeholder when empty
           * (using CSS content from the data-placeholder attribute).
           */}
          <div
            ref={editorRefCallback}
            contentEditable
            role="textbox"
            aria-label={label}
            suppressContentEditableWarning
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              handleInput();
            }}
            data-placeholder={placeholder}
            className={cn(
              "min-w-0 flex-1 whitespace-pre-wrap bg-transparent text-sm outline-none",
              "empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]",
            )}
          />
          {/* Send button — either custom (via renderActions) or default */}
          {renderActions ? (
            renderActions({ canSend })
          ) : (
            <Button
              size="icon"
              variant={canSend ? "default" : "ghost"}
              disabled={!canSend}
              onClick={() => {
                onSend(segments);
              }}
              aria-label="Send message"
              className="size-8 shrink-0 rounded-lg"
            >
              <SendHorizontal className="size-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Keyboard hints shown below the input */}
      <div className="text-muted-foreground flex justify-center gap-3 px-1 pt-1.5 text-2.75">
        <span className="flex items-center gap-1">
          <kbd className="bg-muted border-border rounded border px-1 font-mono text-2.5">
            @
          </kbd>
          insert field
        </span>
        <span className="flex items-center gap-1">
          <kbd className="bg-muted border-border rounded border px-1 font-mono text-2.5">
            ↵
          </kbd>
          send
        </span>
      </div>
    </div>
  );
}

// ── Pure helpers ───────────────────────────────────────────────────

/** Shallow comparison of two segment arrays (by value for text, by id for tokens). */
function segmentsEqual(a: PromptSegment[], b: PromptSegment[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((seg, i) => {
    const other = b[i];
    if (seg.type !== other?.type) {
      return false;
    }
    if (seg.type === "text" && other.type === "text") {
      return seg.value === other.value;
    }
    if (seg.type === "token" && other.type === "token") {
      return seg.token.id === other.token.id;
    }
    return false;
  });
}

/** Get filtered select options for the current value-select phase. */
function getFilteredOptions(
  phase: DropdownPhase,
  asyncResults: SelectOption[],
): SelectOption[] {
  if (phase.phase !== "value-select") {
    return [];
  }
  const { widget } = phase.fieldType;
  const query = phase.query.toLowerCase();
  if (widget.widgetType === "select") {
    return widget.options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        opt.value.toLowerCase().includes(query),
    );
  }
  if (widget.widgetType === "async-select") {
    return asyncResults;
  }
  return [];
}
