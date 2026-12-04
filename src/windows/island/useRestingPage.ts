import { useEffect, useRef } from "react";
import type { IslandMode, IslandPage } from "./types";

// Past the 380ms closing spring (IslandShell.css), while the panel can no longer be seen.
const REST_DELAY_MS = 450;

/**
 * Expanding opens the first page of the header. After the island closes from another page, this
 * puts the first one back while it is hidden, so the next opening finds it already built at its
 * own height instead of mounting it and changing height as the shape starts to move.
 */
export function useRestingPage(mode: IslandMode, page: IslandPage, firstPage: IslandPage | undefined, setPage: (page: IslandPage) => void) {
  const lastMode = useRef(mode);
  const pending = useRef(false);

  useEffect(() => {
    if (lastMode.current !== mode) pending.current = mode === "collapsed";
    lastMode.current = mode;
    if (!pending.current || !firstPage) return;
    const timer = window.setTimeout(() => {
      pending.current = false;
      if (page !== firstPage) setPage(firstPage);
    }, REST_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [firstPage, mode, page, setPage]);
}
