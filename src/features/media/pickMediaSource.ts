/**
 * The media session the island follows, as its key: the first app in the user's order (Settings →
 * Music) that has a session playing, else the first in that order that is open; null when none of
 * the sessions is of a listed app (a new one is listed a moment after it is first seen). Of one
 * app's sessions, such as two tabs of a browser, a playing one comes first. `pinned`, the session
 * picked on the music page, wins over all of that while it is open.
 */
export function pickMediaSource(
  sessions: readonly { id: string; key: string; playing: boolean }[],
  order: readonly { id: string }[],
  pinned: string | null = null,
): string | null {
  if (pinned && sessions.some((session) => session.key === pinned)) return pinned;
  for (const source of order) {
    const playing = sessions.find((session) => session.id === source.id && session.playing);
    if (playing) return playing.key;
  }
  for (const source of order) {
    const open = sessions.find((session) => session.id === source.id);
    if (open) return open.key;
  }
  return null;
}
