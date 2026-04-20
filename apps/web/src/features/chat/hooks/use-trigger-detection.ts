import type { TriggerState } from "../types";

/**
 * Sentinel value returned when no trigger is active.
 */
const NULL_TRIGGER: TriggerState = {
  type: null,
  query: "",
  triggerIndex: -1,
};

/**
 * Scan backwards from the cursor to detect if the user is currently
 * typing a trigger sequence (`@mention` or `/slash`).
 *
 * Algorithm:
 * 1. Walk backwards from `cursorPosition` until we hit a whitespace
 *    character or the start of the string — that gives us the "current word".
 * 2. Check if the first character of that word is `@` or `/`.
 * 3. If yes, return the trigger type and the query (everything after
 *    the trigger character up to the cursor).
 *
 * This is a **pure function** — no DOM dependency.  It operates on the
 * plain-text `textContent` extracted from the contentEditable div.
 *
 * Example: text = "Compare @ante", cursor = 13
 *   → walks back to index 8 (@), returns { type: "mention", query: "ante", triggerIndex: 8 }
 */
export function detectTrigger(
  text: string,
  cursorPosition: number,
): TriggerState {
  if (cursorPosition === 0 || text.length === 0) {
    return NULL_TRIGGER;
  }

  // Find the start of the current word (first whitespace going backwards)
  let tokenStart = cursorPosition;
  while (tokenStart > 0) {
    const char = text[tokenStart - 1];
    if (char === " " || char === "\n" || char === "\t") {
      break;
    }
    tokenStart--;
  }

  const tokenChar = text[tokenStart];
  if (tokenChar === undefined) {
    return NULL_TRIGGER;
  }

  // Slash commands: `/` must be preceded by whitespace or start-of-string
  if (tokenChar === "/") {
    const beforeSlash = tokenStart === 0 ? undefined : text[tokenStart - 1];
    if (
      beforeSlash === undefined ||
      beforeSlash === " " ||
      beforeSlash === "\n" ||
      beforeSlash === "\t"
    ) {
      return {
        type: "slash",
        query: text.slice(tokenStart + 1, cursorPosition),
        triggerIndex: tokenStart,
      };
    }
  }

  // Mentions: `@` at the start of the word
  if (tokenChar === "@") {
    return {
      type: "mention",
      query: text.slice(tokenStart + 1, cursorPosition),
      triggerIndex: tokenStart,
    };
  }

  return NULL_TRIGGER;
}

/**
 * React hook wrapper around `detectTrigger`.
 */
export function useTriggerDetection(
  text: string,
  cursorPosition: number,
): TriggerState {
  return detectTrigger(text, cursorPosition);
}
