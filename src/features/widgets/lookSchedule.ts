/**
 * How long to wait before the next look at what is behind a widget. Every look opens a graphics
 * device and a desktop duplication and drops them again, so a desktop that has stopped changing is
 * looked at less and less often: it only needs noticing when it does change. A wallpaper video, or
 * a window that moves away, changes the colour and brings the short wait back.
 */
const WAITS_MS = [5000, 10000, 20000, 30000] as const;

/** `quietLooks` is how many looks in a row found nothing new. */
export function nextLookDelay(quietLooks: number): number {
  const step = Number.isFinite(quietLooks) ? Math.max(0, Math.floor(quietLooks)) : 0;
  return WAITS_MS[Math.min(step, WAITS_MS.length - 1)];
}
