/**
 * Pure maths for the volume / brightness pop-up's bar: it glides towards the level instead of
 * jumping between readings, so a held key feels continuous whatever the polling interval is.
 */

/** How stiff the spring is, per second: a step is about 90% covered after 220ms. */
export const LEVEL_SPRING_RATE = 18;
/** Within this many points of the target, and this slow (points per second), the bar has landed. */
export const LEVEL_GLIDE_SNAP = 0.15;
const REST_SPEED = 3;

/** Where the bar is and how fast it is moving, in points and points per second. */
export type LevelMotion = { level: number; velocity: number };

/** `level` kept to 0..100, an unreadable value counting as 0. */
export function clampLevel(level: number | undefined) {
  if (typeof level !== "number" || !Number.isFinite(level)) return 0;
  return Math.min(100, Math.max(0, level));
}

/**
 * The bar one frame after `motion`, `elapsedMs` later, pulled towards `target` by a critically
 * damped spring. It keeps its speed when the target moves on, so a level that keeps changing reads
 * as one movement rather than a series of rushes and stops. This is the exact solution, so the
 * result does not depend on the frame rate, and the bar never passes the target.
 */
export function glideLevel({ level, velocity }: LevelMotion, target: number, elapsedMs: number, rate = LEVEL_SPRING_RATE): LevelMotion {
  if (!(elapsedMs > 0)) return { level, velocity };
  const seconds = elapsedMs / 1000;
  const gap = level - target;
  const decay = Math.exp(-rate * seconds);
  const pull = (velocity + rate * gap) * seconds;
  const nextGap = (gap + pull) * decay;
  const nextVelocity = (velocity - rate * pull) * decay;
  const passed = gap !== 0 && Math.sign(nextGap) !== Math.sign(gap);
  if (passed || (Math.abs(nextGap) <= LEVEL_GLIDE_SNAP && Math.abs(nextVelocity) <= REST_SPEED)) {
    return { level: target, velocity: 0 };
  }
  return { level: clampLevel(target + nextGap), velocity: nextVelocity };
}
