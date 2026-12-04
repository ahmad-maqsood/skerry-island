import { useEffect, useRef } from "react";
import type { IslandMode, IslandPage } from "./types";

// Past the 380ms closing spring (IslandShell.css), while the panel can no longer be seen.
const REST_DELAY_MS = 450;

/**
 * The page expanding the island opens: the first one of the header or, with `remember`, the tab
 * shown last (settings is not a tab, so it is never the one reopened). After the island closes
 * from another page, this puts that one back while it is hidden, so the next opening finds it
 * already built at its own height instead of mounting it and changing height as the shape starts
 * to move.
 */
export function useRestingPage(mode: IslandMode, page: IslandPage, tabs: readonly IslandPage[], remember: boolean, setPage: (page: IslandPage) => void) {
  const lastTab = useRef(page);
  if (tabs.includes(page)) lastTab.current = page;
  const restingPage = remember && tabs.includes(lastTab.current) ? lastTab.current : tabs[0];
  const lastMode = useRef(mode);
  // With nothing to remember, the page saved from the last run is put back to the first one too.
  const pending = useRef(!remember && mode === "collapsed");

  useEffect(() => {
    if (lastMode.current !== mode) pending.current = mode === "collapsed";
    lastMode.current = mode;
    if (!pending.current || !restingPage) return;
    const timer = window.setTimeout(() => {
      pending.current = false;
      if (page !== restingPage) setPage(restingPage);
    }, REST_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [restingPage, mode, page, setPage]);

  return restingPage;
}
