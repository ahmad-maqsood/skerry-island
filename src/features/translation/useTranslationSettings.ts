import { useEffect, useState } from "react";
import { readString } from "../../lib/storage.ts";
import { DEFAULT_SETTINGS, STORAGE_KEY, loadSettings, saveTranslationSettings, type TranslationSettings } from "./storage";

/**
 * Told to the other copies in this window when one copy saves a change. One window can
 * hold several copies (the Translation settings page has one for the service section
 * and one for the shortcut row), and each saves the whole object, so a copy that missed
 * an edit would write the old value back: changing the model used to undo a new shortcut.
 * `storage` events only reach other windows.
 */
const SAVED_IN_THIS_WINDOW = "skerry-translation-settings-saved";

/**
 * Settings → Translation → Reset page: shortcut, target language and service go back to their
 * defaults. The custom service's address and models stay, as does the key, which is stored apart.
 */
export function resetTranslationSettings() {
  const { customBaseUrl, models } = loadSettings();
  saveTranslationSettings({ ...DEFAULT_SETTINGS, customBaseUrl, models });
  window.dispatchEvent(new Event(SAVED_IN_THIS_WINDOW));
}

/**
 * Translation settings, saved on every change and kept in sync between the settings
 * window (where they are edited), the translation window (where they are used) and
 * the copies inside one window.
 */
export function useTranslationSettings() {
  const [settings, setSettings] = useState<TranslationSettings>(loadSettings);

  // Writing back a value that came from another copy stores the same string, which
  // announces nothing further, so the copies do not echo each other.
  useEffect(() => {
    const before = readString(STORAGE_KEY);
    // Mounting writes back what was just read, and every copy of this hook does it: skip the
    // write when the stored string already is what would be saved.
    if (before === JSON.stringify(settings)) return;
    saveTranslationSettings(settings);
    if (readString(STORAGE_KEY) !== before) window.dispatchEvent(new Event(SAVED_IN_THIS_WINDOW));
  }, [settings]);

  useEffect(() => {
    const reload = () => setSettings(loadSettings());
    const syncFromOtherWindow = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) reload();
    };
    window.addEventListener("storage", syncFromOtherWindow);
    window.addEventListener(SAVED_IN_THIS_WINDOW, reload);
    return () => {
      window.removeEventListener("storage", syncFromOtherWindow);
      window.removeEventListener(SAVED_IN_THIS_WINDOW, reload);
    };
  }, []);

  return [settings, setSettings] as const;
}
