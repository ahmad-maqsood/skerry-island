import { useCallback, useState } from "react";

/**
 * The height the Controls page's content needs, as ControlsPanel measures it; null until the first
 * measure. getExpandedIslandHeight sizes the island to it.
 */
export function useControlsPageHeight() {
  const [controlsContentHeight, setHeight] = useState<number | null>(null);
  const reportControlsHeight = useCallback((height: number) => setHeight(height), []);
  return { controlsContentHeight, reportControlsHeight };
}
