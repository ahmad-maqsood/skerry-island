import { useCallback, useEffect, useState } from "react";
import { CONTROLS_SETTINGS_KEY, loadControlsSettings, saveControlsSettings } from "./storage.ts";
import { DEFAULT_CONTROLS_SETTINGS, type ControlsSettings } from "./types.ts";

/** Tells the other users of the settings in this window; the storage event only reaches other windows. */
const SAVED_EVENT = "skerry-controls-settings-saved";

/** Settings → Controls → Reset page: every control shows again, in the default order. */
export function resetControlsSettings() {
  saveControlsSettings(DEFAULT_CONTROLS_SETTINGS);
  window.dispatchEvent(new Event(SAVED_EVENT));
}

/** Which controls the Controls page shows, kept in step between the island and the settings window. */
export function useControlsSettings() {
  const [settings, setSettingsState] = useState<ControlsSettings>(loadControlsSettings);

  useEffect(() => {
    const reload = () => setSettingsState(loadControlsSettings());
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONTROLS_SETTINGS_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SAVED_EVENT, reload);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SAVED_EVENT, reload);
    };
  }, []);

  const updateSettings = useCallback((changes: Partial<ControlsSettings>) => {
    setSettingsState((previous) => {
      const next = { ...previous, ...changes };
      saveControlsSettings(next);
      // After this update, so no other component is set while React is running it.
      queueMicrotask(() => window.dispatchEvent(new Event(SAVED_EVENT)));
      return next;
    });
  }, []);

  return { settings, updateSettings };
}
