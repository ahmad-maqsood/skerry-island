import { DEFAULT_CLIPBOARD_HISTORY } from "../../features/clipboard/settings";
import { getClipboardHistory, setClipboardHistorySettings } from "../../features/clipboard/api";
import { resetHideShortcut } from "../../features/hide-shortcut/useHideShortcut";
import { normalizeMusicShortcuts } from "../../features/media/shortcuts";
import { saveMusicShortcuts } from "../../features/media/storage";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";
import { FIRST_LAUNCH_PIXEL_CAT } from "../../features/pixel-cat/model";
import { setPixelCatSettings } from "../../features/pixel-cat/usePixelCat";
import { DEFAULT_PRIVACY_SETTINGS, savePrivacySettings } from "../../features/privacy/storage";
import { resetControlsSettings } from "../../features/quick-controls/useControlsSettings";
import { resetSystemSettings } from "../../features/system-monitor/useSystemMonitor";
import { resetTranslationSettings } from "../../features/translation/useTranslationSettings";
import { firstLaunchClockWeatherSettings } from "../../features/weather/model";
import { setClockWeatherSettings } from "../../features/weather/useClockWeather";
import { forgetPillExtra } from "../../lib/pillExtraMemory";
import type { ResettablePage } from "./pageDefaults";

/**
 * Settings a page keeps outside the island settings (pageDefaults.ts), back to their defaults.
 * Settings only: what the user collected stays (todos, clipboard history, files on the shelf),
 * and so do the keys, folders and installed things.
 */
export async function resetPageStores(page: ResettablePage, notifications: SystemNotificationsController): Promise<void> {
  switch (page) {
    case "shortcuts":
      resetHideShortcut();
      saveMusicShortcuts(normalizeMusicShortcuts(undefined));
      return;
    case "collapsed":
      // As on a fresh install: the cat walks where the time would be (they share the spot).
      setClockWeatherSettings(firstLaunchClockWeatherSettings());
      setPixelCatSettings(FIRST_LAUNCH_PIXEL_CAT);
      savePrivacySettings(DEFAULT_PRIVACY_SETTINGS);
      return;
    case "todos":
      forgetPillExtra("todoCount");
      return;
    case "music":
      // The player order and each song's lyric offset are what the app learned, so they stay.
      saveMusicShortcuts(normalizeMusicShortcuts(undefined));
      return;
    case "translation":
      resetTranslationSettings();
      return;
    case "clipboard":
      forgetPillExtra("shelfCount");
      await resetClipboardSettings();
      return;
    case "messages":
      await resetNotificationChoices(notifications);
      return;
    case "system":
      resetSystemSettings();
      return;
    case "controls":
      resetControlsSettings();
      return;
  }
}

/**
 * Switch, pausing, images and shortcut. How many items are kept, and for how long, stay: lowering
 * them would delete history that is already saved.
 */
async function resetClipboardSettings() {
  const { settings } = await getClipboardHistory();
  const { enabled, paused, captureImages, shortcut, shortcutEnabled } = DEFAULT_CLIPBOARD_HISTORY.settings;
  await setClipboardHistorySettings({ ...settings, enabled, paused, captureImages, shortcut, shortcutEnabled });
}

/** Message text shown again and no app muted. Whether Windows lets Skerry read notifications is not Skerry's to reset. */
async function resetNotificationChoices({ snapshot, toggleHideText, toggleAppMuted }: SystemNotificationsController) {
  if (snapshot.hideText) await toggleHideText(false);
  for (const appId of snapshot.mutedApps) await toggleAppMuted(appId);
}
