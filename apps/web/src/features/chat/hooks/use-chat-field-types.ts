import { useEffect } from "react";
import { useChatPanel } from "../chat-panel-context";
import type { TokenFieldType } from "../types";

/**
 * Register field types for the chat panel from a page component.
 *
 * When the page unmounts (e.g. route change), the field types are cleared
 * so other pages start with an empty list.
 */
export function useChatFieldTypes(fieldTypes: TokenFieldType[]) {
  const { setFieldTypes } = useChatPanel();

  useEffect(() => {
    setFieldTypes(fieldTypes);
    return () => {
      setFieldTypes([]);
    };
  }, [fieldTypes, setFieldTypes]);
}
