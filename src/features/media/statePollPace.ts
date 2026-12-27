/** A player that raised a change event this recently is taken to report its changes. */
export const MEDIA_EVENTS_FRESH_MS = 5000;

/**
 * Whether this 1.5 s tick reads the media state. Every fourth one (6 s) does while nothing plays, or
 * while the player's events are arriving and the poll is only a backup. A player that plays without
 * raising events is read on every tick.
 */
export function readsMediaStateOnTick(tick: number, playing: boolean, lastEventAt: number, now: number): boolean {
  return tick % 4 === 0 || (playing && now - lastEventAt >= MEDIA_EVENTS_FRESH_MS);
}
