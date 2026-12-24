import { useCallback, useEffect, useRef, useState } from "react";
import { readJson, writeJson } from "../../lib/storage";
import { listenIslandMinimizeShortcut } from "./api";
import { SHORTCUT_KINDS, type ShortcutKind } from "./kinds";
import { normalizeHideShortcut, type HideShortcutSettings } from "./model";

/** For this window: the storage event only reaches other windows, and Settings may be inside the island. */
const SAVED_EVENT = "skerry-hide-shortcut-saved";

function load(kind: ShortcutKind) {
  const { storageKey, defaultShortcut } = SHORTCUT_KINDS[kind];
  return normalizeHideShortcut(readJson(storageKey), defaultShortcut);
}

/** Settings → Shortcuts → Reset page: both shortcuts are on with their default keys again. */
export function resetHideShortcut() {
  for (const { storageKey, defaultShortcut } of Object.values(SHORTCUT_KINDS)) {
    writeJson(storageKey, normalizeHideShortcut(undefined, defaultShortcut));
  }
  window.dispatchEvent(new Event(SAVED_EVENT));
}

export function useHideShortcut(kind: ShortcutKind = "minimize") {
  const [settings, setSettings] = useState(() => load(kind));
  useEffect(() => {
    const reload = () => setSettings(load(kind));
    const sync = (event: StorageEvent) => {
      if (event.key === SHORTCUT_KINDS[kind].storageKey || event.key === null) reload();
    };
    window.addEventListener("storage", sync);
    window.addEventListener(SAVED_EVENT, reload);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(SAVED_EVENT, reload);
    };
  }, [kind]);
  const update = useCallback((next: HideShortcutSettings) => {
    writeJson(SHORTCUT_KINDS[kind].storageKey, next);
    setSettings(next);
    window.dispatchEvent(new Event(SAVED_EVENT));
  }, [kind]);
  return [settings, update] as const;
}

/** Owned by the main window, so the keys work without Settings ever being opened. */
export function useHideShortcutRegistration(onPressed: () => void) {
  const onPressedRef = useRef(onPressed);
  useEffect(() => { onPressedRef.current = onPressed; });
  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    void listenIslandMinimizeShortcut(() => onPressedRef.current())
      .then((next) => {
        if (cancelled) next();
        else stop = next;
      })
      .catch((error) => console.error("Failed to listen for the minimize shortcut", error));
    return () => { cancelled = true; stop?.(); };
  }, []);
  useShortcutSync("minimize");
  useShortcutSync("visibility");
}

/** Sends a saved shortcut to the native side at startup and on every change. */
function useShortcutSync(kind: ShortcutKind) {
  const [{ enabled, shortcut }] = useHideShortcut(kind);
  useEffect(() => {
    void SHORTCUT_KINDS[kind].set(enabled, shortcut)
      .catch((error) => console.error(`Failed to update the ${kind} shortcut`, error));
  }, [enabled, kind, shortcut]);
}
