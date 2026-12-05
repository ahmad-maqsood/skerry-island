import type { PluginsSnapshot } from "./api.ts";
import type { PluginFeed } from "./pluginFeed.ts";

/** A plugin to pick in the filter on the Plugins page. */
export type FilterPlugin = { id: string; name: string };

/** Every enabled plugin, by name. */
export function enabledPlugins(snapshot: PluginsSnapshot): FilterPlugin[] {
  return Object.entries(snapshot.registry.installed)
    .filter(([, plugin]) => plugin.enabled)
    .map(([id, plugin]) => ({ id, name: plugin.manifest.name.en }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** The saved choice if it can be used: a plugin that is still enabled, else null (all plugins). */
export function activePluginFilter(chosen: string | null, plugins: readonly FilterPlugin[]): string | null {
  return chosen !== null && plugins.some((plugin) => plugin.id === chosen) ? chosen : null;
}

/** The filter is offered only when there is a choice to make: two or more plugins are enabled. */
export function offersPluginFilter(plugins: readonly FilterPlugin[]): boolean {
  return plugins.length >= 2;
}

/** The feed with only the chosen plugin's items; the whole feed when no plugin is chosen. */
export function filterFeed(feed: PluginFeed, pluginId: string | null): PluginFeed {
  if (pluginId === null) return feed;
  return {
    notifications: feed.notifications.filter((item) => item.pluginId === pluginId),
    sessions: feed.sessions.filter((item) => item.pluginId === pluginId),
  };
}
