import { useCallback, useEffect, useRef } from "react";

// Windows' capture overlay freezes the screen as it opens, so the island must have arrived at the
// edge first: past its 560 ms shape change (IslandShell.css), which outlasts the 320 ms slide.
const TUCK_SETTLE_MS = 700;

/**
 * The Controls tab's Screenshot tile: puts the island at the edge, and takes the picture once it is
 * there. The tuck is a held one, so the cursor passing over the island while an area is picked does
 * not bring it back; a click on it does.
 */
export function useScreenshotTuck(holdTuck: () => void, dismissPreview: () => void) {
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  return useCallback((capture: () => void) => {
    // A pop-up showing would slide the island straight back out.
    dismissPreview();
    holdTuck();
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(capture, TUCK_SETTLE_MS);
  }, [dismissPreview, holdTuck]);
}
