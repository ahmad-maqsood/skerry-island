/**
 * The players on offer on the music page: the open sessions of apps that are not archived. A
 * session is a player, so two sessions of one app (when Windows lists them) are two players. The
 * switcher shows with two or more. An app that shares one session between its sources, such as a
 * browser, is one player here however many tabs make sound.
 */
export function offeredSources<T extends { id: string }>(sessions: readonly T[], archived: readonly { id: string }[]): T[] {
  const hidden = new Set(archived.map((source) => source.id));
  return sessions.filter((session) => !hidden.has(session.id));
}
