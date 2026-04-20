import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import {
  ChevronRight,
  Loader2,
  MessageCircle,
  Paperclip,
  RotateCcw,
  X,
} from "lucide-react";
import Markdown from "react-markdown";
import { cn } from "@workspace/ui/lib/utils";
import { ComparisonDialog } from "~/features/antenna-patterns/components/comparison-dialog";
import type {
  AntennaPattern,
  DiagramType,
  RadiationDataPoint,
} from "~/features/antenna-patterns/types";
import { useChatPanel } from "../chat-panel-context";
import { extractFilterTokens } from "../extract-filters";
import { AttachmentChip } from "../file-upload/attachment-chip";
import {
  parseMsiAttachment,
  serializeAttachments,
} from "../file-upload/file-upload";
import type { MsiAttachment } from "../file-upload/file-upload";
import { FileDropOverlay } from "../file-upload/file-drop-overlay";
import { ModelSelector } from "../model-selector/model-selector";
import { useModels } from "../model-selector/use-models";
import { serializePrompt } from "../serialize-prompt";
import { TokenInput } from "./token-input";
import type { PromptSegment } from "../types";

function toAntennaPattern(row: Record<string, unknown>): AntennaPattern {
  return {
    id: row.id as string,
    hidden: row.hidden as boolean,
    creationDate: String(row.creationDate),
    patternName: row.patternName as string,
    diagramType: row.diagramType as DiagramType,
    antennaModel: row.antennaModel as string,
    bandMHz: row.bandMHz as string,
    frequencyMHz: row.frequencyMHz as string,
    gainDbi: row.gainDbi as number,
    electricTiltExtracted: row.electricTiltExtracted as string,
    electricTiltCalc: row.electricTiltCalc as string,
    patternCreator: row.patternCreator as string,
    originalFileName: row.originalFileName as string,
    channelType: row.channelType as string,
    version: row.version as string,
    comments: row.comments as string,
    horizontalPattern:
      (row.horizontalPattern as RadiationDataPoint[] | null) ?? undefined,
    verticalPattern:
      (row.verticalPattern as RadiationDataPoint[] | null) ?? undefined,
  };
}

const PANEL_MIN_WIDTH = 320;
const PANEL_MAX_WIDTH = 1000;
const PANEL_DEFAULT_WIDTH = 400;
const PANEL_WIDTH_STORAGE_KEY = "chat-panel-width";

function readStoredPanelWidth(): number {
  if (typeof window === "undefined") {
    return PANEL_DEFAULT_WIDTH;
  }
  const raw = window.localStorage.getItem(PANEL_WIDTH_STORAGE_KEY);
  if (raw === null) {
    return PANEL_DEFAULT_WIDTH;
  }
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    return PANEL_DEFAULT_WIDTH;
  }
  return Math.min(Math.max(parsed, PANEL_MIN_WIDTH), PANEL_MAX_WIDTH);
}

export function ChatPanel() {
  const { isOpen, close, fieldTypes, applyFilters } = useChatPanel();
  const [segments, setSegments] = useState<PromptSegment[]>([]);
  const [attachments, setAttachments] = useState<MsiAttachment[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [panelWidth, setPanelWidth] = useState<number>(readStoredPanelWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [messageMeta, setMessageMeta] = useState<
    Record<string, { modelId: string | undefined; recordedAt: string }>
  >({});
  const [pendingFilterConfirmation, setPendingFilterConfirmation] = useState<{
    label: string;
    afterIndex: number;
  } | null>(null);
  const dragCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.localStorage.setItem(
      PANEL_WIDTH_STORAGE_KEY,
      String(panelWidth),
    );
  }, [panelWidth]);

  function handleResizeStart(e: React.PointerEvent) {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = panelWidth;
    const previousUserSelect = document.body.style.userSelect;
    const previousCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "ew-resize";

    function handleMove(ev: PointerEvent) {
      // Panel is anchored to the right edge — dragging the left handle
      // toward the left should grow the panel.
      const delta = startX - ev.clientX;
      const next = Math.min(
        Math.max(startWidth + delta, PANEL_MIN_WIDTH),
        PANEL_MAX_WIDTH,
      );
      setPanelWidth(next);
    }
    function handleEnd() {
      setIsResizing(false);
      document.body.style.userSelect = previousUserSelect;
      document.body.style.cursor = previousCursor;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
    }
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
  }
  const [selectedModelId, setSelectedModelId] = useState<string | undefined>(
    undefined,
  );
  const { data: models = [], isLoading: isLoadingModels } = useModels();
  const effectiveModelId =
    selectedModelId ?? (models.length > 0 ? models[0]?.id : undefined);

  const modelIdRef = useRef(effectiveModelId);
  modelIdRef.current = effectiveModelId;

  const { messages, setMessages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "http://localhost:3001/chat",
      credentials: "include",
      body: () => ({ modelId: modelIdRef.current }),
    }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  // Tag every new message with the model id that was active when it
  // appeared. We can't get this from useChat directly, so we record it
  // ourselves the first time a message id shows up in the array.
  useEffect(() => {
    setMessageMeta((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const msg of messages) {
        if (!(msg.id in next)) {
          next[msg.id] = {
            modelId: modelIdRef.current,
            recordedAt: new Date().toISOString(),
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [messages]);

  function handleClear() {
    setMessages([]);
    setSegments([]);
    setAttachments([]);
    setAttachError(null);
    setMessageMeta({});
    setPendingFilterConfirmation(null);
  }

  // Inject the "Applied filters: ..." confirmation right after the user
  // message that triggered it. We can't append synchronously in handleSend
  // because useChat's internal user-message addition happens asynchronously,
  // so a direct setMessages would land BEFORE the user message.
  useEffect(() => {
    if (pendingFilterConfirmation === null) {
      return;
    }
    const { label, afterIndex } = pendingFilterConfirmation;
    if (messages.length <= afterIndex) {
      return;
    }
    const userMsg = messages[afterIndex];
    if (userMsg?.role !== "user") {
      return;
    }
    setPendingFilterConfirmation(null);
    setMessages((prev) => {
      const insertAt = afterIndex + 1;
      const next = [...prev];
      next.splice(insertAt, 0, {
        id: crypto.randomUUID(),
        role: "assistant" as const,
        parts: [
          {
            type: "text" as const,
            text: `Applied filters: ${label}`,
          },
        ],
      });
      return next;
    });
  }, [messages, pendingFilterConfirmation, setMessages]);

  function handleClose() {
    setSegments([]);
    setAttachments([]);
    setAttachError(null);
    close();
  }

  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files);
    const msiFiles = list.filter((f) => f.name.toLowerCase().endsWith(".msi"));
    if (msiFiles.length === 0) {
      setAttachError("Only .msi files are supported");
      return;
    }
    setAttachError(null);
    const errors: string[] = [];
    const parsed: MsiAttachment[] = [];
    for (const file of msiFiles) {
      try {
        parsed.push(await parseMsiAttachment(file));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${file.name}: ${msg}`);
      }
    }
    if (parsed.length > 0) {
      setAttachments((prev) => [...prev, ...parsed]);
    }
    if (errors.length > 0) {
      setAttachError(errors.join("; "));
    }
  }

  function handleRemoveAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function handlePaperclipClick() {
    fileInputRef.current?.click();
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      void handleFiles(e.target.files);
    }
    e.target.value = "";
  }

  function handleDragEnter(e: React.DragEvent) {
    if (!e.dataTransfer.types.includes("Files")) {
      return;
    }
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  }

  function handleDragOver(e: React.DragEvent) {
    if (e.dataTransfer.types.includes("Files")) {
      e.preventDefault();
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      void handleFiles(e.dataTransfer.files);
    }
  }

  function handleSend(sentSegments: PromptSegment[]) {
    const { text, tokens } = serializePrompt(sentSegments);
    const hasAttachments = attachments.length > 0;
    if (text.trim() === "" && !hasAttachments) {
      return;
    }

    // Always apply filters when tokens are present
    const filters = extractFilterTokens(tokens);
    const filtersApplied =
      filters.length > 0 && applyFilters(filters);

    // Strip token placeholders ([...]) to check for real text
    const textWithoutTokens = text.replace(/\[[^\]]*\]/g, "").trim();

    const filterLabels = filters.map((f) => f.label).join(", ");

    if (textWithoutTokens.length > 0 || hasAttachments) {
      const attachmentText = hasAttachments
        ? serializeAttachments(attachments) + "\n\n"
        : "";
      const finalText = attachmentText + text;
      // Capture the messages length BEFORE the user message is queued.
      // The effect above will inject the confirmation at this index + 1
      // once the user message lands in the array.
      const afterIndex = messages.length;
      void sendMessage({ text: finalText });
      if (filtersApplied) {
        setPendingFilterConfirmation({ label: filterLabels, afterIndex });
      }
    } else if (filtersApplied) {
      // Tokens-only message — no user message is added, so we append the
      // confirmation directly.
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant" as const,
          parts: [
            {
              type: "text" as const,
              text: `Applied filters: ${filterLabels}`,
            },
          ],
        },
      ]);
    }

    setSegments([]);
    setAttachments([]);
    setAttachError(null);
  }

  return (
    <aside
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      style={{ width: isOpen ? panelWidth : 0 }}
      className={cn(
        "bg-card relative flex flex-col overflow-hidden border-l border-border ease-out",
        isResizing ? "" : "transition-[width] duration-300",
        !isOpen && "border-l-0",
      )}
    >
      {isOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize chat panel"
          onPointerDown={handleResizeStart}
          className="hover:bg-primary/40 group absolute top-0 bottom-0 left-0 z-30 w-1 cursor-ew-resize transition-colors"
        />
      )}
      {isOpen && isDragging && <FileDropOverlay />}
      {isOpen && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".msi"
            multiple
            aria-label="Attach MSI files"
            className="hidden"
            onChange={handleFileInputChange}
          />
          {/* Panel header */}
          <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full",
                  status === "submitted" &&
                    "animate-blink bg-amber-400 shadow-[0_0_12px_oklch(0.82_0.18_75)]",
                  status === "streaming" &&
                    "animate-blink bg-emerald-500 shadow-[0_0_12px_oklch(0.72_0.18_152)]",
                  status !== "submitted" &&
                    status !== "streaming" &&
                    "bg-primary shadow-[0_0_8px_var(--primary)]",
                )}
              />
              <h2 className="text-sm font-semibold tracking-tight">Alice</h2>
              {status === "submitted" && (
                <span
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground text-xs italic"
                >
                  thinking…
                </span>
              )}
              {status === "streaming" && (
                <span
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground text-xs italic"
                >
                  streaming…
                </span>
              )}
            </div>
            <div className="flex items-center gap-0.5">
              <ModelSelector
                models={models}
                selectedModelId={effectiveModelId}
                onModelChange={setSelectedModelId}
                isLoading={isLoadingModels}
              />
              <button
                type="button"
                onClick={handleClear}
                disabled={messages.length === 0}
                aria-label="Clear chat"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <RotateCcw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close chat"
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Message area */}
          <div className="flex-1 overflow-y-auto px-4 py-5">
            {messages.length === 0 ? (
              <div className="text-muted-foreground flex h-full items-center justify-center text-center">
                <div className="flex flex-col items-center gap-2">
                  <div className="rounded-full border border-border bg-surface-2 p-3">
                    <MessageCircle
                      className="size-5 opacity-60"
                      strokeWidth={1.75}
                    />
                  </div>
                  <p className="text-xs">Messages will appear here</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "text-sm",
                      message.role === "user" ? "text-right" : "text-left",
                    )}
                  >
                    {message.role === "user" ? (
                      <div className="inline-block max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-left text-primary-foreground shadow-sm">
                        {message.parts.map((part, i) =>
                          part.type === "text" ? (
                            <span key={`${message.id}-${String(i)}`}>
                              {part.text}
                            </span>
                          ) : null,
                        )}
                      </div>
                    ) : (
                      <AssistantMessage
                        messageId={message.id}
                        parts={message.parts}
                        isStreaming={
                          status === "streaming" &&
                          message === messages[messages.length - 1]
                        }
                      />
                    )}
                    {message.role !== "user" && (
                      <MessageDetails
                        message={message}
                        meta={messageMeta[message.id]}
                      />
                    )}
                  </div>
                ))}
                {status === "submitted" && (
                  <div className="text-sm text-left">
                    <LoadingIndicator />
                  </div>
                )}
                <ScrollAnchor messages={messages} status={status} />
              </div>
            )}
          </div>

          {/* Input area pinned at bottom */}
          <div className="shrink-0 border-t border-border bg-card p-3">
            {(attachments.length > 0 || attachError !== null) && (
              <div className="mb-2 flex flex-col gap-1.5">
                {attachments.length > 0 && (
                  <div
                    aria-label="Attached files"
                    className="flex flex-wrap gap-1.5"
                  >
                    {attachments.map((a) => (
                      <AttachmentChip
                        key={a.id}
                        attachment={a}
                        onRemove={handleRemoveAttachment}
                      />
                    ))}
                  </div>
                )}
                {attachError !== null && (
                  <p
                    role="alert"
                    className="text-destructive text-xs"
                  >
                    {attachError}
                  </p>
                )}
              </div>
            )}
            <TokenInput
              segments={segments}
              onSegmentsChange={setSegments}
              onSend={handleSend}
              fieldTypes={fieldTypes}
              placeholder="Message Alice…"
              autoFocus
              forceSendable={attachments.length > 0}
              renderLeading={() => (
                <button
                  type="button"
                  onClick={handlePaperclipClick}
                  aria-label="Attach files"
                  className="text-muted-foreground hover:text-foreground hover:bg-accent inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-colors"
                >
                  <Paperclip className="size-4" />
                </button>
              )}
            />
          </div>
        </>
      )}
    </aside>
  );
}

interface UIMessageLike {
  id: string;
  role: string;
  parts: readonly Record<string, unknown>[];
}

interface MessageDetailsProps {
  message: UIMessageLike;
  meta?: { modelId: string | undefined; recordedAt: string };
}

function MessageDetails({ message, meta }: MessageDetailsProps) {
  const [open, setOpen] = useState(false);

  const partSummary = message.parts.map((part, i) => {
    const type = typeof part.type === "string" ? part.type : "unknown";
    if (type === "text") {
      const text = typeof part.text === "string" ? part.text : "";
      const preview = text.length > 60 ? text.slice(0, 60) + "…" : text;
      return {
        key: `p-${String(i)}`,
        type,
        detail: `${String(text.length)} chars · "${preview}"`,
      };
    }
    if (type.startsWith("tool-")) {
      const state = typeof part.state === "string" ? part.state : "?";
      return {
        key: `p-${String(i)}`,
        type,
        detail: `state: ${state}`,
      };
    }
    return { key: `p-${String(i)}`, type, detail: "" };
  });

  return (
    <div
      className={cn(
        "mt-1 flex flex-col text-2.75",
        message.role === "user" ? "items-end" : "items-start",
      )}
    >
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={`${open ? "Hide" : "Show"} message details`}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 rounded px-1 py-0.5"
      >
        <ChevronRight
          className={cn(
            "size-3 transition-transform",
            open && "rotate-90",
          )}
        />
        details
      </button>
      {open && (
        <div className="bg-muted/60 text-muted-foreground border-border mt-1 max-w-[85%] rounded-md border px-2 py-1.5 text-left font-mono text-2.5 leading-relaxed">
          <div>
            <span className="font-semibold">id:</span> {message.id.slice(0, 8)}
          </div>
          <div>
            <span className="font-semibold">role:</span> {message.role}
          </div>
          {meta?.modelId !== undefined && (
            <div>
              <span className="font-semibold">model:</span> {meta.modelId}
            </div>
          )}
          {meta && (
            <div>
              <span className="font-semibold">recorded:</span>{" "}
              {new Date(meta.recordedAt).toLocaleTimeString()}
            </div>
          )}
          <div>
            <span className="font-semibold">parts:</span>{" "}
            {String(message.parts.length)}
          </div>
          {partSummary.map((p) => (
            <div key={p.key} className="pl-2">
              · <span className="text-foreground/80">{p.type}</span>
              {p.detail !== "" && (
                <span className="text-muted-foreground"> — {p.detail}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScrollAnchor({
  messages,
  status,
}: {
  messages: unknown[];
  status: string;
}) {
  const anchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    anchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  return <div ref={anchorRef} aria-hidden />;
}

const LOADING_MESSAGES = [
  "Consulting the radiation gods...",
  "Aligning the antenna elements...",
  "Untangling the electromagnetic waves...",
  "Warming up the signal processor...",
  "Calibrating the polar coordinates...",
  "Asking the electrons nicely...",
  "Rotating the beam pattern...",
  "Tuning into the right frequency...",
  "Measuring the side lobes...",
  "Calculating the gain budget...",
  "Checking the VSWR one more time...",
  "Searching for the main lobe...",
];

function pickLoadingMessage() {
  return (
    LOADING_MESSAGES[Math.floor(Math.random() * LOADING_MESSAGES.length)] ??
    LOADING_MESSAGES[0] ??
    ""
  );
}

/**
 * Shown while waiting for the first token from the LLM.
 * Rendered conditionally — mounts when waiting, unmounts when tokens arrive.
 */
function LoadingIndicator() {
  const [message, setMessage] = useState(pickLoadingMessage);

  useEffect(() => {
    const id = setInterval(() => {
      setMessage(pickLoadingMessage());
    }, 3000);
    return () => {
      clearInterval(id);
    };
  }, []);

  return (
    <div className="bg-muted text-muted-foreground inline-flex items-center gap-2 rounded-lg px-3 py-2">
      <Loader2 className="size-3.5 animate-spin" />
      <span className="text-sm italic">{message}</span>
    </div>
  );
}

interface AssistantMessageProps {
  messageId: string;
  parts: readonly Record<string, unknown>[];
  isStreaming: boolean;
}

function AssistantMessage({
  messageId,
  parts,
  isStreaming,
}: AssistantMessageProps) {
  const textContent = parts
    .filter((part) => part.type === "text")
    .map((part) => part.text as string)
    .join("");

  // Show the loading indicator whenever the model is still working and
  // no text has streamed in yet — including the gap between a tool call
  // completing and the first text token of the follow-up response.
  const isWaitingForText = isStreaming && textContent.length === 0;

  return (
    <>
      {parts.map((part, i) => {
        if (part.type === "tool-compareAntennaPatterns") {
          const toolPart = part as unknown as ToolComparisonPartData;
          return (
            <ToolComparisonPart
              key={`${messageId}-tool-${String(i)}`}
              part={toolPart}
            />
          );
        }
        if (part.type === "tool-lookupAntennaModel") {
          const toolPart = part as unknown as ToolModelDetailsPartData;
          return (
            <ToolModelDetailsPart
              key={`${messageId}-tool-${String(i)}`}
              part={toolPart}
            />
          );
        }
        if (part.type === "tool-lookupSiteDeployments") {
          const toolPart = part as unknown as ToolSiteDeploymentsPartData;
          return (
            <ToolSiteDeploymentsPart
              key={`${messageId}-tool-${String(i)}`}
              part={toolPart}
            />
          );
        }
        return null;
      })}
      {textContent.length > 0 && (
        <div className="bg-muted prose prose-sm dark:prose-invert prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-pre:my-2 prose-li:my-0 inline-block max-w-[85%] rounded-lg px-3 py-2">
          <Markdown>{textContent}</Markdown>
          {isStreaming && <span className="animate-pulse">▍</span>}
        </div>
      )}
      {isWaitingForText && <LoadingIndicator />}
    </>
  );
}

interface ToolComparisonPartData {
  type: string;
  toolCallId: string;
  state: string;
  input?: { patternName1: string; patternName2: string };
  output?: {
    success: boolean;
    patterns?: Record<string, unknown>[];
    error?: string;
  };
}

function ToolComparisonPart({ part }: { part: ToolComparisonPartData }) {
  const [dialogOpen, setDialogOpen] = useState(true);

  if (
    part.state === "input-streaming" ||
    part.state === "input-available"
  ) {
    return (
      <div className="bg-muted my-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
        <Loader2 className="size-4 animate-spin" />
        <span>
          Looking up patterns: {part.input?.patternName1} &amp;{" "}
          {part.input?.patternName2}...
        </span>
      </div>
    );
  }

  if (part.state === "output-available" && part.output) {
    if (!part.output.success) {
      return (
        <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
          {part.output.error}
        </div>
      );
    }

    const first = part.output.patterns?.[0];
    const second = part.output.patterns?.[1];
    if (!first || !second) {
      return null;
    }

    const pattern1 = toAntennaPattern(first);
    const pattern2 = toAntennaPattern(second);

    return (
      <>
        <button
          type="button"
          onClick={() => {
            setDialogOpen(true);
          }}
          className="bg-muted hover:bg-muted/80 my-2 w-full rounded-lg px-3 py-2 text-left text-sm transition-colors"
        >
          Comparison: {pattern1.patternName} vs {pattern2.patternName}
          {!dialogOpen && (
            <span className="text-muted-foreground ml-2">
              (click to reopen)
            </span>
          )}
        </button>
        <ComparisonDialog
          patterns={[pattern1, pattern2]}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      </>
    );
  }

  if (part.state === "output-error") {
    return (
      <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
        Failed to compare patterns. Please try again.
      </div>
    );
  }

  return null;
}

interface ModelDetail {
  modelName: string;
  manufacturer: string;
  antennaType: string;
  frequencyRangeMHz: string;
  maxGainDbi: number | null;
  beamwidthHorizontal: number | null;
  beamwidthVertical: number | null;
  polarization: string;
  connectorType: string;
  dimensions: string;
  weightKg: number | null;
  radomeIncluded: boolean;
  description: string;
}

interface ToolModelDetailsPartData {
  type: string;
  toolCallId: string;
  state: string;
  input?: { modelName: string };
  output?: {
    success: boolean;
    models?: ModelDetail[];
    error?: string;
  };
}

function SpecRow({ label, value }: { label: string; value: string }) {
  if (value === "") {
    return null;
  }
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function ModelDetailCard({ model }: { model: ModelDetail }) {
  return (
    <div className="bg-background border-border rounded-md border p-3">
      <div className="mb-2">
        <div className="font-semibold">{model.modelName}</div>
        <div className="text-muted-foreground text-xs">
          {model.manufacturer}
          {model.antennaType !== "" && ` · ${model.antennaType}`}
        </div>
      </div>
      <div className="space-y-1 text-xs">
        <SpecRow label="Freq range" value={model.frequencyRangeMHz !== "" ? `${model.frequencyRangeMHz} MHz` : ""} />
        <SpecRow label="Max gain" value={model.maxGainDbi !== null ? `${String(model.maxGainDbi)} dBi` : ""} />
        <SpecRow label="Beamwidth H" value={model.beamwidthHorizontal !== null ? `${String(model.beamwidthHorizontal)}°` : ""} />
        <SpecRow label="Beamwidth V" value={model.beamwidthVertical !== null ? `${String(model.beamwidthVertical)}°` : ""} />
        <SpecRow label="Polarization" value={model.polarization} />
        <SpecRow label="Connector" value={model.connectorType} />
        <SpecRow label="Dimensions" value={model.dimensions} />
        <SpecRow label="Weight" value={model.weightKg !== null ? `${String(model.weightKg)} kg` : ""} />
        <SpecRow label="Radome" value={model.radomeIncluded ? "Yes" : "No"} />
      </div>
      {model.description !== "" && (
        <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
          {model.description}
        </p>
      )}
    </div>
  );
}

function ToolModelDetailsPart({
  part,
}: {
  part: ToolModelDetailsPartData;
}) {
  if (
    part.state === "input-streaming" ||
    part.state === "input-available"
  ) {
    return (
      <div className="bg-muted my-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
        <Loader2 className="size-4 animate-spin" />
        <span>Looking up model details for {part.input?.modelName}...</span>
      </div>
    );
  }

  if (part.state === "output-available" && part.output) {
    if (!part.output.success) {
      return (
        <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
          {part.output.error}
        </div>
      );
    }

    const models = part.output.models ?? [];
    if (models.length === 0) {
      return null;
    }

    return (
      <div className="my-2 space-y-2">
        {models.map((model) => (
          <ModelDetailCard key={model.modelName} model={model} />
        ))}
      </div>
    );
  }

  if (part.state === "output-error") {
    return (
      <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
        Failed to look up model details. Please try again.
      </div>
    );
  }

  return null;
}

interface SiteDeploymentEntry {
  site: {
    id: string;
    name: string;
    lat: number | null;
    lng: number | null;
    address: string;
    siteType: string;
    owner: string;
    status: string;
  };
  models: { modelName: string; manufacturer: string }[];
}

interface ToolSiteDeploymentsPartData {
  type: string;
  toolCallId: string;
  state: string;
  input?: { query: string };
  output?: {
    success: boolean;
    query?: string;
    sites?: SiteDeploymentEntry[];
    error?: string;
  };
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "active"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
      : status === "planned"
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
        : "bg-muted text-muted-foreground";
  return (
    <span
      className={cn(
        "inline-block rounded px-1.5 py-0.5 text-2.5 font-medium uppercase tracking-wide",
        tone,
      )}
    >
      {status === "" ? "unknown" : status}
    </span>
  );
}

function SiteCard({ entry }: { entry: SiteDeploymentEntry }) {
  const { site, models } = entry;
  const coords =
    site.lat !== null && site.lng !== null
      ? `${site.lat.toFixed(4)}, ${site.lng.toFixed(4)}`
      : null;

  return (
    <div className="bg-background border-border rounded-md border p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <div className="font-semibold">{site.name}</div>
          <div className="text-muted-foreground text-xs">
            {site.siteType !== "" && site.siteType}
            {site.siteType !== "" && site.owner !== "" && " · "}
            {site.owner !== "" && `owner: ${site.owner}`}
          </div>
        </div>
        <StatusBadge status={site.status} />
      </div>
      <div className="space-y-1 text-xs">
        <SpecRow label="Address" value={site.address} />
        <SpecRow label="Coordinates" value={coords ?? ""} />
        <SpecRow label="Models" value={String(models.length)} />
      </div>
      {models.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs">
          {models.map((m) => (
            <li
              key={`${site.id}-${m.modelName}`}
              className="text-muted-foreground"
            >
              · <span className="text-foreground">{m.modelName}</span>{" "}
              <span className="text-muted-foreground">({m.manufacturer})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ToolSiteDeploymentsPart({
  part,
}: {
  part: ToolSiteDeploymentsPartData;
}) {
  if (part.state === "input-streaming" || part.state === "input-available") {
    return (
      <div className="bg-muted my-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
        <Loader2 className="size-4 animate-spin" />
        <span>Looking up sites for {part.input?.query}...</span>
      </div>
    );
  }

  if (part.state === "output-available" && part.output) {
    if (!part.output.success) {
      return (
        <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
          {part.output.error}
        </div>
      );
    }

    const entries = part.output.sites ?? [];
    if (entries.length === 0) {
      return null;
    }

    return (
      <div className="my-2 space-y-2">
        {entries.map((entry) => (
          <SiteCard key={entry.site.id} entry={entry} />
        ))}
      </div>
    );
  }

  if (part.state === "output-error") {
    return (
      <div className="bg-destructive/10 text-destructive my-2 rounded-lg px-3 py-2 text-sm">
        Failed to look up sites. Please try again.
      </div>
    );
  }

  return null;
}
