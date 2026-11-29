import type { CollapsedItem, CollapsedSlot } from "../../features/appearance/types";

/**
 * The pill design's idle bar: with nothing going on it shrinks to a short pill, like a phone's, and
 * only widens again for something that is happening (islandShape.ts has the shape).
 */

/** The narrowest idle pill; Rust accepts down to 120 (geometry.rs). */
export const MIN_COMPACT_PILL_WIDTH = 124;
/** The narrowest pill that shows a message preview. */
export const MIN_PILL_PREVIEW_WIDTH = 280;

/**
 * Whether the pill has nothing going on: no song playing, no message or pop-up, no timer, and no
 * todo whose title the bar is showing. A todo count, the weather or files on the shelf are not
 * something happening. A manual width (Appearance → Size) is the user's own, so it never shrinks.
 */
export function isIdlePill({ pill, autoWidth, songPlaying, hasPreview, hasTimer, collapsedItem, taskTitle }: {
  pill: boolean;
  autoWidth: boolean;
  songPlaying: boolean;
  hasPreview: boolean;
  hasTimer: boolean;
  collapsedItem: CollapsedItem | null;
  taskTitle: string | null;
}) {
  return pill && autoWidth && !songPlaying && !hasPreview && !hasTimer
    && !(collapsedItem === "todo" && taskTitle !== null);
}

/**
 * What stays on the idle pill, in the user's order: the time (or the pixel cat in its place) and
 * the status light. Beside the cat the light goes too, as the cat already makes the pill wider.
 * The text slot stays in the list, hidden by IslandPill.css, so a message arriving finds it ready.
 */
export function idlePillSlots(layout: readonly CollapsedSlot[], catOn: boolean): readonly CollapsedSlot[] {
  const catShown = catOn && layout.includes("clock");
  return layout.filter((slot) => slot === "text" || slot === "clock" || (slot === "pulse" && !catShown));
}
