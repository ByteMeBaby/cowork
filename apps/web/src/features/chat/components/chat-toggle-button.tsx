import { Sparkles } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { useChatPanel } from "../chat-panel-context";

export function ChatToggleButton() {
  const { isOpen, toggle } = useChatPanel();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Open chat"
      aria-hidden={isOpen || undefined}
      tabIndex={isOpen ? -1 : undefined}
      className={cn(
        "fixed bottom-6 right-6 z-50 inline-flex items-center justify-center gap-2 rounded-full border border-border-strong bg-card pl-3 pr-4 text-sm font-medium text-foreground shadow-lg shadow-black/10 transition-all duration-300 hover:bg-surface-2 hover:shadow-xl",
        isOpen
          ? "pointer-events-none h-10 scale-75 opacity-0"
          : "h-11 scale-100 opacity-100",
      )}
    >
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Sparkles className="size-3.5" strokeWidth={2.25} />
        <span
          aria-hidden
          className="absolute inset-0 animate-ping rounded-full bg-primary/40"
        />
      </span>
      Ask Alice
    </button>
  );
}
