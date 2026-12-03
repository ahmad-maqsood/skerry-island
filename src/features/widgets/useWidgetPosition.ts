import { useEffect } from "react";
import { listenWidgetMoved, saveWidgetPosition } from "./api";

/** After a drag stops, the place is kept. */
const SETTLE_MS = 500;

/** Keeps the widget window's place across restarts. */
export function useWidgetPosition() {
  useEffect(() => {
    let timer = 0;
    const unlisten = listenWidgetMoved(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void saveWidgetPosition().catch((error: unknown) => console.warn("Could not save the widget position", error));
      }, SETTLE_MS);
    });
    return () => {
      window.clearTimeout(timer);
      void unlisten.then((stop) => stop()).catch(() => {});
    };
  }, []);
}
