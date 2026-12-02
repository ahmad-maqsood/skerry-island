import { useCallback, useEffect, useRef } from "react";

// Windows' capture overlay freezes the screen as it opens, so the island must have arrived at the
// edge first: past its 560 ms shape change (IslandShell.css), which outlasts the 320 ms slide.
const TUCK_SETTLE_MS = 700;
// How long after the capture starts the tuck stays held: time to pick an area. Windows tells us
// nothing when the overlay closes, so after this the island goes back to a normal tuck.
const PICK_HOLD_MS = 5000;
// While the cursor is still on the island at that moment, the hold ends a little later.
const RECHECK_MS = 500;

/**
 * The Controls tab's Screenshot tile: puts the island at the edge, and takes the picture once it is
 * there. The tuck is held while an area is picked, so the cursor passing over the island then does
 * not bring it back. Once the picking time is over the hold turns into an ordinary tuck (`softenHold`):
 * hovering the island brings it out again, as it did before the screenshot, with no click needed.
 */
export function useScreenshotTuck(holdTuck: () => void, dismissPreview: () => void, softenHold: () => void) {
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  return useCallback((capture: () => void) => {
    // A pop-up showing would slide the island straight back out.
    dismissPreview();
    holdTuck();
    const release = () => {
      // The cursor is on the island: wait until it leaves, so the island does not pop open under it.
      if (document.querySelector(".island:hover")) {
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
