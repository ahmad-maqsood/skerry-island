/** The player picked on the music page, with what is needed to find it again if its key moves. */
export type Pin = { key: string; id: string; title: string | null };

type PinnableSession = { key: string; id: string; title: string | null };

/**
 * Where a pick is now. Windows numbers the sessions of one app in its own order (session keys, see
 * `session_keys` natively), so when an earlier tab of a browser closes, the later tabs move up a
 * number and a pick by key would land on another tab or on none. A session of an app that has
 * several carries its song's title, so the pick follows its title instead: to the session of the
 * same app that now has the title it had. A title that only changed (the tab went on to its next
 * song) with nothing else carrying the old one leaves the pick on its key. A pick whose session
 * is not there at all is returned as it was, for the caller's forgetting delay.
 */
export function rematchPin(pin: Pin | null, sessions: readonly PinnableSession[]): Pin | null {
  if (!pin) return null;
  const sameApp = sessions.filter((session) => session.id === pin.id);
  const at = (session: PinnableSession): Pin => ({ key: session.key, id: session.id, title: session.title ?? pin.title });
  const found = sameApp.find((session) => session.key === pin.key);
  const moved = pin.title === null ? undefined : sameApp.find((session) => session.key !== pin.key && session.title === pin.title);
  if (found) {
    const sameSong = pin.title === null || found.title === null || found.title === pin.title;
    return sameSong || !moved ? at(found) : at(moved);
  }
  return moved ? at(moved) : pin;
}
