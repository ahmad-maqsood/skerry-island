import type { PageDot } from "../../features/appearance/types";
import { completePageOrder } from "../../features/appearance/settingsLimits.ts";
import type { IslandFeatures } from "./features.ts";
import type { IslandPage } from "./types";

/**
 * The pages Ctrl + wheel steps through, in the header's order: the page dots
 * (translation only while it opens inside the island, a detached clipboard not at all, since
 * both open a window of their own), with messages and plugins where they were dragged to.
 */
export function wheelPageOrder(pageOrder: PageDot[], features: IslandFeatures, clipboardDetached: boolean): IslandPage[] {
  const pages: IslandPage[] = [];
  for (const dot of completePageOrder(pageOrder)) {
    if (dot === "clipboard" && clipboardDetached) continue;
    if (features[dot]) pages.push(dot);
  }
  return pages;
}

/** The page `direction` (1 down, -1 up) steps from `page` to, round the ends; null with nowhere to go. */
export function nextWheelPage(pages: IslandPage[], page: IslandPage, direction: 1 | -1): IslandPage | null {
  if (pages.length === 0) return null;
  const index = pages.indexOf(page);
  if (index < 0) return pages[direction > 0 ? 0 : pages.length - 1];
  const next = pages[(index + direction + pages.length) % pages.length];
  return next === page ? null : next;
}
