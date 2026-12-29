import type { CollapsedItem, CollapsedSlot } from "../../features/appearance/types";

/**
 * The pill design's idle bar: with nothing going on it shrinks to a short pill, like a phone's, and
 * only widens again for something that is happening (islandShape.ts has the shape).
 */

/** The narrowest idle pill; Rust accepts down to 120 (geometry.rs). */
export const MIN_COMPACT_PILL_WIDTH = 124;
/**
 * The narrowest automatic width with neither the cat nor the dog on the bar. Hugging the light, the
 * time or weather and the minimize button alone leaves a stub of an island with its items bunched
 * up; the pet's lane is what gives it its shape otherwise.
 */
export const MIN_PETLESS_WIDTH = 196;

/** `width`, held at MIN_PETLESS_WIDTH when no pet is on the bar. A manual width is the user's own. */
export function withPetlessMinimum(width: number, petShown: boolean, autoWidth: boolean) {
  return petShown || !autoWidth ? width : Math.max(width, MIN_PETLESS_WIDTH);
}

/** The narrowest pill that shows a message preview. */
export const MIN_PILL_PREVIEW_WIDTH = 280;

/**
 * Whether the pill has nothing going on: no song playing, no message or pop-up, no timer, and no
 * text to show (a todo's title, or the todo count, a switch the user turned on). The weather, the
 * CPU usage and the shelf count do not need the text: the idle pill widens just enough for them. A manual width (Appearance → Size) is the user's own, so it
 * never shrinks.
 */
export function isIdlePill({ pill, autoWidth, songPlaying, hasPreview, hasTimer, collapsedItem, taskTitle, todoCountShown = false }: {
  pill: boolean;
  autoWidth: boolean;
  songPlaying: boolean;
  hasPreview: boolean;
  hasTimer: boolean;
  collapsedItem: CollapsedItem | null;
  taskTitle: string | null;
  todoCountShown?: boolean;
}) {
  return pill && autoWidth && !songPlaying && !hasPreview && !hasTimer
    && !(collapsedItem === "todo" && (taskTitle !== null || todoCountShown));
}

/**
 * What is on the idle pill, in the user's order: whatever is switched on (a switched-off item draws
 * nothing). Beside the cat the status light goes, as the cat already makes the pill wider. The
 * text slot stays in the list, hidden by IslandPill.css, so a message arriving finds it ready.
 */
export function idlePillSlots(layout: readonly CollapsedSlot[], catOn: boolean): readonly CollapsedSlot[] {
  const catShown = catOn && layout.includes("clock");
  return catShown ? layout.filter((slot) => slot !== "pulse") : layout;
}
