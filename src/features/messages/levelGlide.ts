/**
 * Pure maths for the volume / brightness pop-up's bar: it glides towards the level instead of
 * jumping between readings, so a held key feels continuous whatever the polling interval is.
 */

/** Time constant of the glide in ms: after this long the bar has covered about 63% of the gap. */
export const LEVEL_GLIDE_TAU_MS = 70;
/** Within this many points of the target the bar simply lands on it. */
export const LEVEL_GLIDE_SNAP = 0.15;

/** `level` kept to 0..100, an unreadable value counting as 0. */
export function clampLevel(level: number | undefined) {
  if (typeof level !== "number" || !Number.isFinite(level)) return 0;
  return Math.min(100, Math.max(0, level));
}

/**
 * The level one frame after `current`, `elapsedMs` later, moving towards `target`. It is an
 * exponential approach, so the result does not depend on the frame rate (two 8 ms frames land
 * where one 16 ms frame does). It never overshoots.
 */
export function glideLevel(current: number, target: number, elapsedMs: number, tauMs = LEVEL_GLIDE_TAU_MS) {
  if (!(elapsedMs > 0)) return current;
  const gap = target - current;
  if (Math.abs(gap) <= LEVEL_GLIDE_SNAP) return target;
  return current + gap * (1 - Math.exp(-elapsedMs / tauMs));
}
