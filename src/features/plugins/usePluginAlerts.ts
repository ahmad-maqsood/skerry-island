import { useMemo } from "react";
import { heldAlerts } from "./pluginPopups.ts";
import { usePluginFeed } from "./usePluginFeed.ts";
import { usePluginPopupSettings } from "./usePluginPopupSettings.ts";

/** The alerts waiting to be marked seen (the first is the one to show), and how to mark one. */
export function usePluginAlerts() {
  const { notifications, dismiss } = usePluginFeed();
  const { off } = usePluginPopupSettings();
  const alerts = useMemo(() => heldAlerts(notifications, new Set(off)), [notifications, off]);
  return { alerts, markSeen: dismiss };
}
