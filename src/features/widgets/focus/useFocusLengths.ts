import { useCallback, useEffect, useState } from "react";
import type { FocusLengths } from "./model";
import { FOCUS_LENGTHS_KEY, loadFocusLengths, saveFocusLengths } from "./storage";

/** The focus and break lengths, kept in step between the widget and the settings window. */
export function useFocusLengths() {
  const [lengths, setLengths] = useState(loadFocusLengths);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === FOCUS_LENGTHS_KEY) setLengths(loadFocusLengths());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const change = useCallback((next: FocusLengths) => {
    saveFocusLengths(next);
    setLengths(loadFocusLengths());
  }, []);

  return [lengths, change] as const;
}
