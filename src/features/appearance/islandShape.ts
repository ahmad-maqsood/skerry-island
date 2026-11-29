import type { IslandSettings, IslandShape } from "./types";

/**
 * The capsule is built but not offered yet (user request 2026-11-18: disable capsule feature for now): the settings
 * row is hidden and a saved "capsule" reads as the notch. Flip this to ship it.
 */
export const CAPSULE_SHAPE_ENABLED = false;

/** The shapes that float below the top edge, with a fully round collapsed bar. */
export function isFloatingShape(shape: IslandShape) {
  return shape !== "notch";
}

/** The saved shape; anything unknown, or the capsule while it is not offered, reads as the notch. */
export function normalizeIslandShape(value: unknown): IslandShape {
  if (value === "pill") return "pill";
  return CAPSULE_SHAPE_ENABLED && value === "capsule" ? "capsule" : "notch";
}

/**
 * `settings` with another shape chosen in Settings. Choosing the pill also switches the material to
 * its own theme, Onyx; the user can still pick another while on the pill. Leaving the pill brings
 * the earlier material back, unless they had picked another one meanwhile.
 */
export function withIslandShape(settings: IslandSettings, islandShape: IslandShape): IslandSettings {
  if (islandShape === settings.islandShape) return settings;
  if (islandShape === "pill") {
    return { ...settings, islandShape, material: "onyx", materialBeforePill: settings.material };
  }
  const restore = settings.islandShape === "pill" && settings.material === "onyx";
  return { ...settings, islandShape, material: restore ? settings.materialBeforePill : settings.material };
}

/**
 * Gap between the top of the work area and a floating island, in logical px. Rust takes it as the
 * window's vertical margin (clamped there to 0..160), so tucks still slide to the screen edge.
 */
export const CAPSULE_TOP_GAP = 8;

/**
 * The settings as the island draws them. The notch keeps the user's own values (and the same
 * object). The pill and the capsule float a little below the top edge, a full pill while collapsed: its
 * collapsed corner radius is half the bar's height, which Rust also uses to round the hit area.
 */
export function shapedSettings(settings: IslandSettings): IslandSettings {
  if (!isFloatingShape(settings.islandShape)) return settings;
  return {
    ...settings,
    marginY: Math.max(settings.marginY, CAPSULE_TOP_GAP),
    collapsedCornerRadius: settings.collapsedHeight / 2,
  };
}
