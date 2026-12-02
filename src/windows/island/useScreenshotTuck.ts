import { useCallback, useEffect, useRef } from "react";
import { listenIslandHover } from "./api";

// Windows' capture overlay freezes the screen as it opens, so the island must have arrived at the
// edge first: past its 560 ms shape change (IslandShell.css), which outlasts the 320 ms slide.
const TUCK_SETTLE_MS = 700;
// How long after the capture starts the tuck stays held: time to pick an area. Windows tells us
// nothing when the overlay closes, so after this the island goes back to a normal tuck.
const PICK_HOLD_MS = 5000;
// While the cursor is still on the island at that moment, the hold ends a little later, but not
// for long: whatever the cursor is doing, the hold ends after this many more checks.
const RECHECK_MS = 500;
const MAX_RECHECKS = 6;

/**
 * The Controls tab's Screenshot tile: puts the island at the edge, and takes the picture once it is
 * there. The tuck is held while an area is picked, so the cursor passing over the island then does
 * not bring it back. Once the picking time is over the hold turns into an ordinary tuck (`softenHold`):
 * hovering the island brings it out again, as it did before the screenshot, with no click needed.
 */
export function useScreenshotTuck(holdTuck: () => void, dismissPreview: () => void, softenHold: () => void) {
  const timerRef = useRef<number | undefined>(undefined);
  // Whether the cursor is on the island, as the native side sees it. The page's own `:hover` is
  // not used: while Windows' capture overlay has the mouse, the page gets no "mouse left", so a
  // cancelled capture left `:hover` stuck on, the hold was never softened and the tucked island
  // stayed dead to hovering.
  const cursorOnIsland = useRef(false);
  useEffect(() => {
    let didCancel = false;
    let unlisten: (() => void) | null = null;
    listenIslandHover((inside) => { cursorOnIsland.current = inside; })
      .then((next) => (didCancel ? next() : (unlisten = next)))
      .catch((error) => console.error("Failed to listen for island hover", error));
    return () => {
      didCancel = true;
      unlisten?.();
      window.clearTimeout(timerRef.current);
    };
  }, []);
  return useCallback((capture: () => void) => {
    // A pop-up showing would slide the island straight back out.
    dismissPreview();
    holdTuck();
    let rechecks = 0;
    const release = () => {
      // The cursor is on the island: wait until it leaves, so the island does not pop open under it.
      if (cursorOnIsland.current && rechecks < MAX_RECHECKS) {
        rechecks += 1;
        timerRef.current = window.setTimeout(release, RECHECK_MS);
        return;
      }
      softenHold();
    };
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      capture();
      timerRef.current = window.setTimeout(release, PICK_HOLD_MS);
    }, TUCK_SETTLE_MS);
  }, [dismissPreview, holdTuck, softenHold]);
}
