import { useEffect, useState } from "react";
import { readJson, writeJson } from "../../lib/storage";

const STORAGE_KEY = "skerry-fullscreen-apps";
/** For this window: the storage event only reaches other windows. */
const SAVED_EVENT = "skerry-fullscreen-apps-saved";
const KEPT = 8;

function load(): string[] {
  const value: unknown = readJson(STORAGE_KEY);
  return Array.isArray(value) ? value.filter((app): app is string => typeof app === "string" && app !== "") : [];
}

/** Notes an app seen full screen, newest first, so Settings can offer it as an exception. */
export function rememberFullscreenApp(app: string) {
  const apps = load();
  if (apps[0] === app) return;
  writeJson(STORAGE_KEY, [app, ...apps.filter((other) => other !== app)].slice(0, KEPT));
  window.dispatchEvent(new Event(SAVED_EVENT));
}

export function useFullscreenApps() {
  const [apps, setApps] = useState(load);
  useEffect(() => {
    const reload = () => setApps(load());
    window.addEventListener("storage", reload);
    window.addEventListener(SAVED_EVENT, reload);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener(SAVED_EVENT, reload);
    };
  }, []);
  return apps;
}
