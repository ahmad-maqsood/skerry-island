import { dismissKey, type FeedNotification } from "./pluginFeed.ts";

/** Reads the saved ids of plugins whose pop-ups are off: strings only, no repeats. A plugin not listed has them on. */
export function normalizePopupsOff(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === "string" && item !== ""))];
}

/** The list of plugins with pop-ups off after one plugin's pop-ups are switched on or off. */
export function withPluginPopup(off: readonly string[], pluginId: string, on: boolean): string[] {
  const rest = off.filter((id) => id !== pluginId);
  return on ? rest : [...rest, pluginId];
}

/**
 * The pop-up for what the plugins have published since the last look: at most one, the newest of
 * the notifications not seen before (the others are on the Notifications page). A notification
 * counts as seen once looked at, so switching a plugin's pop-ups on later does not bring old ones
 * back. Nothing pops up for a plugin whose pop-ups are off, or for a notification older than
 * `startedAt`: when a plugin starts it lists what it already knows, which is not news. A plugin can
 * mark a notification `catchUp` when it is still worth showing after a start (a reminder for an event
 * that has not happened yet); that one pops up once for each start of the island until cleared.
 */
export function nextPluginPopup(
  seen: ReadonlySet<string>,
  notifications: readonly FeedNotification[],
  off: ReadonlySet<string>,
  startedAt: number,
): { popup: FeedNotification | null; seen: Set<string> } {
  const nextSeen = new Set(seen);
  let popup: FeedNotification | null = null;
  for (const item of notifications) {
    const key = dismissKey(item);
    if (nextSeen.has(key)) continue;
    nextSeen.add(key);
    // A persistent one is held on the island instead (heldAlerts).
    // One marked catchUp still pops up if it came due before the island started (the PC was off).
    if (item.persistent || off.has(item.pluginId) || (item.receivedAt < startedAt && !item.catchUp)) continue;
    if (!popup || item.receivedAt > popup.receivedAt) popup = item;
  }
  return { popup, seen: nextSeen };
}

/**
 * The notifications to hold on the island until marked seen, oldest first. One that came due before
 * the island started still counts: nobody has seen it. Plugins with pop-ups off hold nothing.
 */
export function heldAlerts(notifications: readonly FeedNotification[], off: ReadonlySet<string>): FeedNotification[] {
  return notifications.filter((item) => item.persistent && !off.has(item.pluginId)).sort((a, b) => a.receivedAt - b.receivedAt);
}
