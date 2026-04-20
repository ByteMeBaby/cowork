import { useEffect, useRef, useState } from "react";
import { MessageCircle, SendHorizontal, X } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import type { PromptSegment, TokenFieldType } from "../types";
import { hasContent, serializePrompt } from "../serialize-prompt";
import { TokenInput } from "./token-input";

interface ChatButtonProps {
  fieldTypes?: TokenFieldType[];
  onSend?: (text: string, tokens: PromptSegment[]) => void;
}

/**
 * Floating chat button + expandable prompt bar.
 *
 * This is the top-level chat UI that appears at the bottom of the screen.
 * It has two visual states:
 *
 * ## Closed state
 * A large circular button centered at the bottom of the viewport with
 * a `MessageCircle` icon. Clicking it opens the prompt bar.
 *
 * ## Open state
 * A full-width prompt bar (`max-w-3xl`) slides up from the bottom with
 * a gradient fade and backdrop blur. The circular button morphs into a
 * small send button that physically "travels" to the send position in
 * the prompt bar. Both icons (MessageCircle ↔ SendHorizontal) crossfade
 * with a spin animation during the transition.
 *
 * The "travelling button" trick works because the button is always
 * mounted (never unmounted/remounted). Its position changes via CSS
 * transitions — from centered at the bottom to right-aligned inside
 * the prompt bar layout.
 */
export function ChatButton({ fieldTypes = [], onSend }: ChatButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  // The prompt content as an ordered list of text/token segments
  const [segments, setSegments] = useState<PromptSegment[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-focus the contentEditable editor when the prompt bar opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        const editor = containerRef.current?.querySelector("[contenteditable]");
        if (editor instanceof HTMLElement) {
          editor.focus();
        }
      }, 100);
      return () => {
        clearTimeout(timer);
      };
    }
  }, [isOpen]);

  function handleOpen() {
    setIsOpen(true);
  }

  // Close: clear input and collapse the prompt bar
  function handleClose() {
    setSegments([]);
    setIsOpen(false);
  }

  // Send: serialize segments to plain text, fire callback, then close
  function handleSend(sentSegments: PromptSegment[]) {
    const { text } = serializePrompt(sentSegments);
    if (text.trim() === "") {
      return;
    }
    onSend?.(text, sentSegments);
    setSegments([]);
    setIsOpen(false);
  }

  const canSend = hasContent(segments);

  return (
    <div ref={containerRef} className="fixed inset-x-0 bottom-0 z-50">
      {/* ── Prompt bar ── slides up when open, unmounts when closed */}
      {isOpen && (
        <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500 ease-out fill-mode-both">
          {/* Gradient fade from transparent to background */}
          <div className="from-background/0 to-background pointer-events-none h-6 bg-linear-to-b" />
          <div className="bg-background/80 px-4 pb-4 backdrop-blur-sm">
            <div className="mx-auto max-w-3xl">
              <div className="relative">
                {/* Close button — small X in the top-right corner */}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close chat"
                  className={cn(
                    "text-muted-foreground hover:text-foreground absolute -top-3 -right-3 z-10 flex size-6 items-center justify-center rounded-full",
                    "bg-muted border-border border shadow-sm",
                    "transition-all duration-200 hover:scale-110",
                  )}
                >
                  <X className="size-3" />
                </button>

                {/* The inline prompt editor with token support */}
                <TokenInput
                  segments={segments}
                  onSegmentsChange={setSegments}
                  onSend={handleSend}
                  fieldTypes={fieldTypes}
                  placeholder="Message co-work..."
                  renderActions={() => (
                    // Spacer div — the travelling button overlays this position
                    // when the prompt bar is open, so we reserve the space
                    <div className="size-8" />
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/*
       * ── Travelling icon button ── always mounted (never unmounts).
       *
       * This button serves double duty:
       *  - **Closed**: large circle centered at bottom → opens the chat
       *  - **Open**: small square aligned to the send-button spot → sends message
       *
       * Because it's always in the DOM, CSS transitions smoothly animate
       * its size, position, and border-radius between the two states.
       *
       * The two icons (MessageCircle and SendHorizontal) are both rendered
       * as `position: absolute` inside the button. They crossfade using
       * opacity + scale + rotation transitions:
       *  - MessageCircle: visible when closed, spins out + shrinks when open
       *  - SendHorizontal: hidden when closed, spins in + grows when open
       */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500 ease-out",
          isOpen ? "px-4 pb-5.5" : "flex justify-center pb-6",
        )}
      >
        <div
          className={cn(
            "transition-all duration-500 ease-out",
            isOpen ? "mx-auto flex max-w-3xl justify-end pr-2.5" : "",
          )}
        >
          <button
            type="button"
            onClick={isOpen ? () => { handleSend(segments); } : handleOpen}
            disabled={isOpen && !canSend}
            aria-label={isOpen ? "Send message" : "Open chat"}
            className={cn(
              "pointer-events-auto relative flex items-center justify-center transition-all duration-500 ease-out",
              "disabled:pointer-events-none disabled:opacity-50",
              isOpen
                ? cn(
                    "size-8 rounded-lg",
                    canSend
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )
                : "bg-primary text-primary-foreground size-14 rounded-full shadow-lg",
            )}
          >
            {/* MessageCircle — visible when closed, spins out when open */}
            <MessageCircle
              className={cn(
                "absolute transition-all duration-500 ease-out",
                isOpen
                  ? "size-4 rotate-360 scale-0 opacity-0"
                  : "size-6 rotate-0 scale-100 opacity-100",
              )}
            />
            {/* SendHorizontal — hidden when closed, spins in when open */}
            <SendHorizontal
              className={cn(
                "absolute transition-all duration-500 ease-out",
                isOpen
                  ? "size-4 rotate-0 scale-100 opacity-100"
                  : "size-6 -rotate-360 scale-0 opacity-0",
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
