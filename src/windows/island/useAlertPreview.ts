import { useMemo } from "react";
import type { MessagePreview } from "../../features/messages/messagePreview";
import { usePluginAlerts } from "../../features/plugins";

/** The oldest unseen plugin alert as a pop-up that does not time out, or null. */
export function useAlertPreview(enabled: boolean): MessagePreview | null {
  const { alerts } = usePluginAlerts();
  const first = enabled ? alerts[0] : undefined;
  const more = alerts.length - 1;
  const key = first ? `${first.pluginId}/${first.id}` : null;
  const appName = first?.appName ?? "";
  const title = first?.title ?? "";
  const body = first?.body ?? "";
  const at = first?.receivedAt ?? 0;
  return useMemo(() => key === null ? null : {
    id: `alert-${key}`, appId: `plugin:${key}`, appDisplayName: appName, title, body,
    timestamp: at, receivedAt: at, kind: "plugin" as const, alert: { key, more },
  }, [key, appName, title, body, at, more]);
}
