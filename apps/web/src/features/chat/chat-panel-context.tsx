import { createContext, useContext, useRef, useState } from "react";
import type { PromptSegment, TokenFieldType, TokenFilter } from "./types";

type SendHandler = (text: string, segments: PromptSegment[]) => void;
type ApplyFiltersHandler = (filters: TokenFilter[]) => void;

interface ChatPanelContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  fieldTypes: TokenFieldType[];
  setFieldTypes: (types: TokenFieldType[]) => void;
  onSend: SendHandler | undefined;
  setOnSend: (handler: SendHandler | undefined) => void;
  applyFilters: (filters: TokenFilter[]) => boolean;
  setApplyFilters: (handler: ApplyFiltersHandler | undefined) => void;
}

const ChatPanelContext = createContext<ChatPanelContextValue | null>(null);

export function ChatPanelProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [fieldTypes, setFieldTypes] = useState<TokenFieldType[]>([]);
  const onSendRef = useRef<SendHandler | undefined>(undefined);
  const applyFiltersRef = useRef<ApplyFiltersHandler | undefined>(undefined);

  function open() {
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function toggle() {
    setIsOpen((prev) => !prev);
  }

  function setOnSend(handler: SendHandler | undefined) {
    onSendRef.current = handler;
  }

  function setApplyFilters(handler: ApplyFiltersHandler | undefined) {
    applyFiltersRef.current = handler;
  }

  return (
    <ChatPanelContext value={{
      isOpen,
      open,
      close,
      toggle,
      fieldTypes,
      setFieldTypes,
      onSend: onSendRef.current,
      setOnSend,
      applyFilters(filters: TokenFilter[]) {
        const handler = applyFiltersRef.current;
        if (!handler) {
          return false;
        }
        handler(filters);
        return true;
      },
      setApplyFilters,
    }}>
      {children}
    </ChatPanelContext>
  );
}

export function useChatPanel(): ChatPanelContextValue {
  const ctx = useContext(ChatPanelContext);
  if (ctx === null) {
    throw new Error("useChatPanel must be used within a ChatPanelProvider");
  }
  return ctx;
}
