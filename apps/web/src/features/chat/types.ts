import type React from "react";

// ─── Trigger Detection ───────────────────────────────────────────────
// Used by `detectTrigger()` to report what kind of trigger character
// the user typed (`/` for slash commands, `@` for mentions) and where
// in the text it started. `query` is everything after the trigger char
// up to the cursor.  Example: typing "@ante" → type="mention", query="ante".

export type TriggerType = "slash" | "mention";

export interface TriggerState {
  type: TriggerType | null;
  query: string;
  /** Character index of the trigger character (`@` or `/`) in the text */
  triggerIndex: number;
}

// ─── Widget System ───────────────────────────────────────────────────
// Each token field type declares a `widget` that controls how the user
// picks a value during the "value-select" dropdown phase.
//
// Widget types:
//   select        – static list of options (filtered client-side)
//   async-select  – server-side search, results fetched on each keystroke
//   date          – native date picker
//   number        – numeric input with optional min/max/step
//   custom        – render-prop for fully custom UI

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectWidgetConfig {
  widgetType: "select";
  options: SelectOption[];
}

export interface AsyncSelectWidgetConfig {
  widgetType: "async-select";
  /** Called with the user's typed query; returns matching options */
  search: (query: string) => Promise<SelectOption[]>;
  /** Debounce delay before firing search (default 300ms) */
  debounceMs?: number;
}

export interface DateWidgetConfig {
  widgetType: "date";
}

export interface NumberWidgetConfig {
  widgetType: "number";
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
}

export interface CustomWidgetConfig {
  widgetType: "custom";
  render: (props: {
    onSelect: (value: string, label: string) => void;
    onCancel: () => void;
  }) => React.ReactNode;
}

export type WidgetConfig =
  | SelectWidgetConfig
  | AsyncSelectWidgetConfig
  | DateWidgetConfig
  | NumberWidgetConfig
  | CustomWidgetConfig;

// ─── Token Field Types ───────────────────────────────────────────────
// A "field type" defines one kind of @-mentionable token.  For example
// the antenna-patterns page registers a field type with id "antenna-pattern",
// icon Radio, and an async-select widget that searches patterns from the API.
// The consumer provides an array of these to <TokenInput>.

export interface TokenColorConfig {
  bg: string;
  text: string;
  border?: string;
}

export interface TokenFieldType {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  widget: WidgetConfig;
  color: TokenColorConfig;
  /** When true, the token displays as "Field: Value" instead of just "Value" */
  showLabelInToken?: boolean;
}

// ─── Tokens ──────────────────────────────────────────────────────────
// A Token is an inserted value — one resolved @-mention.
// It lives inside the contentEditable as a <span contentEditable="false">
// with data-* attributes storing these fields.

export interface Token {
  id: string;
  /** Which field type this token belongs to (e.g. "antenna-pattern") */
  fieldTypeId: string;
  /** The actual value (e.g. the pattern name "K742215") */
  value: string;
  /** Display label shown inside the inline span */
  label: string;
}

// ─── Prompt Segments ─────────────────────────────────────────────────
// The contentEditable div's content is modelled as an ordered list of
// segments.  Plain text between tokens is a "text" segment; each
// resolved @-mention is a "token" segment.
//
// Example for "Compare [K742215] and [K742216]":
//   [
//     { type: "text", value: "Compare " },
//     { type: "token", token: { label: "K742215", ... } },
//     { type: "text", value: " and " },
//     { type: "token", token: { label: "K742216", ... } },
//   ]

export type PromptSegment =
  | { type: "text"; value: string }
  | { type: "token"; token: Token };

// ─── Dropdown State Machine ──────────────────────────────────────────
// The dropdown above the input has three phases:
//
//   closed       – nothing shown
//   type-select  – user typed `@`, show list of available field types
//                  (e.g. "Antenna Pattern", "Date", etc.)
//   value-select – user picked a field type, now show its widget
//                  to pick the actual value

export type DropdownPhase =
  | { phase: "closed" }
  | { phase: "type-select"; query: string }
  | { phase: "value-select"; fieldType: TokenFieldType; query: string };

// ─── Component Props ─────────────────────────────────────────────────
// TokenInput is a controlled component.  The parent owns `segments`
// and receives updates via `onSegmentsChange`.  `onSend` fires when
// the user presses Enter (without Shift).

export interface TokenInputProps {
  segments: PromptSegment[];
  onSegmentsChange: (segments: PromptSegment[]) => void;
  onSend: (segments: PromptSegment[]) => void;
  fieldTypes: TokenFieldType[];
  placeholder?: string;
  label?: string;
  className?: string;
  /** Focus the editor automatically when the component mounts */
  autoFocus?: boolean;
  /** Override the default send button with custom action buttons */
  renderActions?: (props: { canSend: boolean }) => React.ReactNode;
  /** Render content inside the input pill, before the editable area */
  renderLeading?: () => React.ReactNode;
  /** Allow sending even when the segments are empty (e.g. attachments only) */
  forceSendable?: boolean;
}

// ─── Token Filters ────────────────────────────────────────────────
// A filter operation extracted from a chat token, ready to be applied
// to a TanStack Table column filter.

export interface TokenFilter {
  /** Column accessor key (e.g. "patternName", "diagramType") */
  columnId: string;
  /** The value to filter by */
  value: string;
  /** Display label for the confirmation message */
  label: string;
}
