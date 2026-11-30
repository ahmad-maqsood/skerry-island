/** How long after a change a level still counts as moving. */
export const LEVEL_ACTIVE_MS = 1500;
/** How often a moving level is read. */
export const LEVEL_ACTIVE_POLL_MS = 40;

/**
 * The new level (0 to 100) when a reading of the volume or brightness moved by at least `minStep`
 * from the one before it, else null. `previous` is undefined until the first reading is in, so the
 * level the PC is at when the app starts (or when polling resumes) is not news.
 */
export function levelChange(previous: number | undefined, level: number, minStep = 1): number | null {
  if (previous === undefined) return null;
  return Math.abs(level - previous) >= minStep ? level : null;
}

/**
 * How often to read a level next: quickly while it has been moving, so the bar follows a held key
 * or a dragged slider closely, and at the idle pace otherwise.
 */
export function levelPollDelay(sinceChangeMs: number, idleMs: number) {
  return sinceChangeMs < LEVEL_ACTIVE_MS ? Math.min(LEVEL_ACTIVE_POLL_MS, idleMs) : idleMs;
}
