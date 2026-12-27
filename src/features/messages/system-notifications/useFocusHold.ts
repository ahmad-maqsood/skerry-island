import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { SystemNotificationPreview } from "./useSystemNotifications";
import type { SystemNotification } from "./types";

/** Long enough for the island to open for the finished round before the summary is tried. */
const SUMMARY_DELAY_MS = 1500;

export type FocusHold = {
  /** A focus round is running and app pop-ups are to wait for it. */
  active: boolean;
  title: string;
  body: (count: number, apps: string) => string;
};

/**
 * Keeps app notifications from popping up during a focus round, then says once what arrived, as soon
 * as the collapsed island can show it. They are all in the Messages page meanwhile. Returns `take`,
 * which the listener asks about each new notification: true means it was held.
 */
export function useFocusHold(
  focus: FocusHold | undefined,
  canPreview: boolean,
  items: readonly SystemNotification[],
  show: (preview: SystemNotificationPreview) => void,
) {
  const active = focus?.active === true;
  const held = useRef(new Map<string, string>());
  const latest = useRef({ focus, items });
  useLayoutEffect(() => {
    latest.current = { focus, items };
  });

  useEffect(() => {
    if (active || !canPreview || !held.current.size) return;
    const timer = window.setTimeout(() => {
      const { focus: text, items: present } = latest.current;
      // Whatever was cleared or read in the meantime is not news any more.
      const waiting = [...held.current].filter(([id]) => present.some((item) => item.id === id));
      held.current.clear();
      if (!text || !waiting.length) return;
      const now = Date.now();
      show({
        id: `focus-${now}`,
        appId: "focus",
        appDisplayName: text.title,
        title: text.title,
        body: text.body(waiting.length, [...new Set(waiting.map(([, app]) => app))].join(", ")),
        timestamp: now,
        receivedAt: now,
        kind: "focus",
      });
    }, SUMMARY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [active, canPreview, show]);

  return useCallback((id: string, app: string) => {
    if (!latest.current.focus?.active) return false;
    held.current.set(id, app);
    return true;
  }, []);
}
