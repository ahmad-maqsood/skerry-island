import { useCallback, useMemo, useSyncExternalStore } from "react";
import { openPluginLink } from "./api.ts";
import { addDismissed, buildFeed, dismissKey, type FeedNotification, type PluginFeed } from "./pluginFeed.ts";
import { getDismissed, setDismissed, subscribeDismissed } from "./dismissedStore.ts";
import { enabledPlugins, type FilterPlugin } from "./pluginFilter.ts";
import { usePlugins } from "./usePlugins.ts";

export type PluginFeedController = PluginFeed & {
  /** Every enabled plugin, by name. */
  plugins: FilterPlugin[];
  dismiss: (item: FeedNotification) => void;
  dismissAll: (items: readonly FeedNotification[]) => void;
  /** Runs the item's action (for links, opens the page). Does nothing for an item with no action. */
  open: (item: { pluginId: string; action: string | null }) => void;
};

/** The plugins' notifications and sessions for the island, minus the notifications the user cleared. */
export function usePluginFeed(): PluginFeedController {
  const snapshot = usePlugins();
  const dismissed = useSyncExternalStore(subscribeDismissed, getDismissed);
  const feed = useMemo(() => buildFeed(snapshot, new Set(dismissed)), [snapshot, dismissed]);
  const plugins = useMemo(() => enabledPlugins(snapshot), [snapshot]);

  const dismissAll = useCallback((items: readonly FeedNotification[]) => {
    if (items.length === 0) return;
    setDismissed(addDismissed(getDismissed(), items.map(dismissKey)));
  }, []);
  const dismiss = useCallback((item: FeedNotification) => dismissAll([item]), [dismissAll]);
  const open = useCallback((item: { pluginId: string; action: string | null }) => {
    if (!item.action) return;
    void openPluginLink(item.pluginId, item.action).catch((error) => console.error("Failed to open plugin link", error));
  }, []);

  return { ...feed, plugins, dismiss, dismissAll, open };
}
