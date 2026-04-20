import type { PromptSegment, Token } from "./types";

/**
 * Convert a PromptSegment[] into a plain-text string + extracted tokens.
 *
 * Text segments are concatenated as-is.  Token segments become "[label]"
 * in the text and the Token object is collected into the `tokens` array.
 *
 * Example:
 *   segments = [text("Compare "), token("K742215"), text(" and "), token("K742216")]
 *   → { text: "Compare [K742215] and [K742216]", tokens: [K742215, K742216] }
 *
 * This is used when sending the prompt to the backend — the text is
 * human-readable and the tokens array carries structured metadata.
 */
export function serializePrompt(segments: PromptSegment[]): {
  text: string;
  tokens: Token[];
} {
  const tokens: Token[] = [];
  const textParts = segments.map((seg) => {
    if (seg.type === "text") {
      return seg.value;
    }
    tokens.push(seg.token);
    return `[${seg.token.label}]`;
  });
  return { text: textParts.join(""), tokens };
}

/** Returns true if segments contain at least one token or non-empty text. */
export function hasContent(segments: PromptSegment[]): boolean {
  return segments.some((seg) =>
    seg.type === "token" ? true : seg.value.trim().length > 0,
  );
}
