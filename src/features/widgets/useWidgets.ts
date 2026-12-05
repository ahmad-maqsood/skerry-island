import { useEffect, useState } from "react";
import { getWidgets, listenWidgetsChanged, setWidget, setWidgetsLocked, type WidgetId, type WidgetsState } from "./api";

/** The widgets' switches as the native side has them; `state` is null until it has been read. */
export function useWidgets() {
  const [state, setState] = useState<WidgetsState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getWidgets()
      .then((next) => { if (!cancelled) setState(next); })
      .catch((reason: unknown) => { if (!cancelled) setError(String(reason)); });
    const unlisten = listenWidgetsChanged((next) => { if (!cancelled) setState(next); });
    unlisten.catch((reason: unknown) => console.warn("Could not follow the widget switches", reason));
    return () => {
      cancelled = true;
      void unlisten.then((stop) => stop()).catch(() => {});
    };
  }, []);

  const toggle = async (widget: WidgetId, enabled: boolean) => {
    setError(null);
    try {
      setState(await setWidget(widget, enabled));
    } catch (reason) {
      setError(String(reason));
    }
  };

  const setLocked = async (locked: boolean) => {
    setError(null);
    try {
      setState(await setWidgetsLocked(locked));
    } catch (reason) {
      setError(String(reason));
    }
  };

  return { state, error, toggle, setLocked };
}
