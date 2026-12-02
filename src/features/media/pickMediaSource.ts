/**
 * The media session the island follows: the first in the user's order (Settings → Music) that is
 * playing, else the first in that order that is open; null when none of the sessions is listed
 * (a new one is listed a moment after it is first seen). `pinned`, the player picked on the music
 * page, wins over all of that while it is open.
 */
export function pickMediaSource(
  sessions: readonly { id: string; playing: boolean }[],
  order: readonly { id: string }[],
  pinned: string | null = null,
): string | null {
  const present = new Map(sessions.map((session) => [session.id, session]));
  if (pinned && present.has(pinned)) return pinned;
  return order.find((source) => present.get(source.id)?.playing)?.id
    ?? order.find((source) => present.has(source.id))?.id
    ?? null;
}
