import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { IslandMode, IslandPage } from "./types";
import type { PreviewSnapshot } from "./panelPreviewPlan";
import { openDetachedClipboardHistory } from "../clipboard/api";
import { showClipboardHistoryIsland } from "../../features/clipboard/api";
import { loadLastPage, saveLastPage } from "./lastPage";
import { initialNavigationState, navigationReducer } from "./navigationState";

/**
 * Collapsed / expanded / tucked mode and the open page of the island. The state and what each
 * action does to it are in navigationState.ts; these are the callbacks the island calls.
 */
export function useIslandNavigation() {
  const [state, dispatch] = useReducer(navigationReducer, undefined, () => initialNavigationState(loadLastPage()));
  const { mode, page, tucked, held, peek, peekRetractDelayMs, messagePeek, automatic } = state;
  const [isPreviewing, setIsPreviewing] = useState(false);
  useEffect(() => saveLastPage(page), [page]);
  const clipboardShortcutToggleAt = useRef(0);

  const applyPreviewState = useCallback((snapshot: PreviewSnapshot) => dispatch({ type: "restore", snapshot }), []);
  const setIslandMode = useCallback((nextMode: IslandMode) => dispatch({ type: "setMode", mode: nextMode }), []);
  const setPage = useCallback((nextPage: IslandPage) => dispatch({ type: "setPage", page: nextPage }), []);
  const collapseIsland = useCallback(() => dispatch({ type: "collapse" }), []);
  const tuckIsland = useCallback(() => dispatch({ type: "tuck" }), []);
  const minimizeToEdge = useCallback(() => dispatch({ type: "minimize" }), []);
  /** Tucks to the edge until the tucked island is clicked (releaseHold). */
  const holdTuck = useCallback(() => dispatch({ type: "hold" }), []);
  /**
   * Tucks after idling. Given a delay, hovering only peeks the island out and it slides
   * back that long after the cursor leaves, like a minimized one; null leaves it out.
   */
  const idleTuck = useCallback((retractDelayMs: number | null) => dispatch({ type: "idleTuck", retractDelayMs }), []);
  const revealIsland = useCallback(() => dispatch({ type: "reveal" }), []);
  /**
   * Slides out for a message preview and back once it has gone (useIslandTucking holds the
   * peek while the preview shows), so a line pops into the island and returns to a line.
   */
  const revealForMessage = useCallback(() => dispatch({ type: "revealForMessage" }), []);
  /** A click on a held island: it comes out and stays until it is tucked again. */
  const releaseHold = useCallback(() => dispatch({ type: "releaseHold" }), []);
  /** A held island stays at the edge but hovering brings it out again (the screenshot tuck uses this once the capture is over). */
  const softenHold = useCallback(() => dispatch({ type: "softenHold" }), []);
  /** The pop-up's peek is over, or the cursor took it over: the island shows its ordinary content again. */
  const settleMessagePeek = useCallback(() => dispatch({ type: "settleMessagePeek" }), []);
  /** Slides out under the cursor; a minimized island slides back when it leaves. */
  const peekIsland = useCallback(() => dispatch({ type: "peek" }), []);
  const endPeek = useCallback(() => dispatch({ type: "endPeek" }), []);
  /** After opening a page from a peeking island: it still slides back once the cursor leaves. */
  const resumePeek = useCallback(() => dispatch({ type: "resumePeek" }), []);

  const openIslandPage = useCallback((nextPage: IslandPage) => {
    if (nextPage === "clipboard" && openDetachedClipboardHistory()) return;
    dispatch({ type: "openPage", page: nextPage });
  }, []);

  /** For pages that open by themselves (a todo timer running out): a held island stays tucked. */
  const openIslandPageForAlert = useCallback((nextPage: IslandPage) => dispatch({ type: "openPageForAlert", page: nextPage }), []);

  const openClipboardHistory = useCallback(() => {
    openIslandPage("clipboard");
  }, [openIslandPage]);

  const toggleClipboardHistory = useCallback(() => {
    const now = Date.now();

    if (now - clipboardShortcutToggleAt.current < 250) {
      return;
    }

    clipboardShortcutToggleAt.current = now;

    if (openDetachedClipboardHistory()) return;

    if (mode === "expanded" && page === "clipboard") {
      setIslandMode("collapsed");
      return;
    }

    void showClipboardHistoryIsland().catch((error) => console.error("Failed to show clipboard island", error));
    openClipboardHistory();
  }, [mode, openClipboardHistory, page, setIslandMode]);

  return {
    isPreviewing, setIsPreviewing, applyPreviewState,
    mode,
    isTucked: tucked,
    isHeld: held,
    isPeeking: peek && !tucked,
    /** Tucked such that hovering only peeks it out (minimized, or idle-tucked with retract). */
    retractsAfterPeek: peek,
    messagePeek,
    settleMessagePeek,
    peekRetractDelayMs,
    tuckedAutomatically: automatic,
    page,
    setPage,
    collapseIsland,
    tuckIsland,
    revealIsland,
    revealForMessage,
    minimizeToEdge,
    holdTuck,
    releaseHold,
    softenHold,
    openIslandPageForAlert,
    idleTuck,
    peekIsland,
    endPeek,
    resumePeek,
    openIslandPage,
    toggleClipboardHistory,
  };
}
