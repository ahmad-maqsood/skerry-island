import { DEFAULT_SETTINGS } from "../../features/appearance/settingsDefaults.ts";
import type { IslandSettings } from "../../features/appearance/types.ts";
import type { SettingsCategory } from "./categories.ts";

/**
 * Pages with a "Reset page" button, and the island settings (skerry-settings) each one edits.
 * Appearance has its own reset (ResetAppearanceButton); General, Advanced, Plugins, Changelog and
 * About have none: they hold operating system choices, installed things or no settings at all.
 *
 * A page also resets what it keeps outside the island settings (pageResetStores.ts). Data is never
 * reset: todos, clipboard history, saved keys and folders stay as they are.
 */
const PAGE_ISLAND_KEYS = {
  behavior: [
    "expandTrigger", "autoCollapseSeconds", "ctrlWheelPages", "rememberLastPage",
    "marginY", "positionLocked",
    "autoTuck", "alwaysShowOnDesktop", "showMinimizeButton", "minimizeUntilClick", "tuckDelaySeconds",
    "keepVisibleWhileLyrics", "keepVisibleWhileTodoRunning",
    "tuckStyle", "tuckEdgeHeight",
    "gameHideIsland", "gameHideExceptions", "gameDoNotDisturb", "gameShowNotices", "gameNoticeSeconds",
  ],
  // The keys live outside the island settings (pageResetStores.ts).
  shortcuts: [],
  collapsed: [
    "collapsedLayout", "collapsedHidden", "collapsedPriority", "collapsedShowCover",
    "collapsedAutoWidth", "collapsedWidth", "collapsedHeight", "collapsedPadding",
  ],
  todos: [
    "todoEnabled", "carryOverIncompleteTodos", "enableTodoReorder", "todoReorderVersion", "todoVisibleRows",
    "todoTimerEnabled", "todoTimerReminder", "todoTimerReminderSound", "quietWhileFocusing",
    "showIdleTodoCount", "rotateTodos", "todoRotationMode", "todoRotationSeconds", "todoScrollSpeed",
  ],
  music: [
    "musicEnabled", "musicWavesStillWithSystem",
    "lyricsFolder", "lyricsOnline", "lyricsOnMusicPage", "lyricsOnCollapsed", "lyricWordFill", "lyricsOffsetMs",
  ],
  translation: ["translationEnabled"],
  clipboard: [
    "clipboardVisibleRows", "clipboardDetached", "clipboardCloseOnBlur",
    "shelfEnabled", "shelfShowCount", "shelfAutoCleanupDays",
  ],
  messages: [
    "messagePreviewSeconds", "messageAutoExpand", "messageExpandMaxWidth", "messageExpandMaxHeight",
    "messageExpandApps", "messageExpandClipboard", "messageExpandMusic", "messageExpandCharger", "messageExpandSeconds",
    "clipboardPopup", "musicPopup", "chargerPopup", "bluetoothPopup",
    "airplanePopup", "capsLockPopup", "volumePopup", "brightnessPopup",
  ],
  system: ["systemMonitorEnabled"],
  controls: ["controlsEnabled"],
} as const satisfies Partial<Record<SettingsCategory, readonly (keyof IslandSettings)[]>>;

export type ResettablePage = keyof typeof PAGE_ISLAND_KEYS;

export function isResettablePage(category: SettingsCategory): category is ResettablePage {
  return Object.prototype.hasOwnProperty.call(PAGE_ISLAND_KEYS, category);
}

/** The island settings the page edits, in the order the page lists them. */
export function pageIslandKeys(page: ResettablePage): readonly (keyof IslandSettings)[] {
  return PAGE_ISLAND_KEYS[page];
}

/**
 * `settings` with the page's own settings back at their defaults; everything the page does not
 * edit is left alone. Lists are copied, so the defaults themselves are never shared.
 */
export function withPageDefaults(settings: IslandSettings, page: ResettablePage): IslandSettings {
  const reset: Record<string, unknown> = {};
  for (const key of PAGE_ISLAND_KEYS[page]) {
    const value = DEFAULT_SETTINGS[key];
    reset[key] = Array.isArray(value) ? [...value] : value;
  }
  return { ...settings, ...reset } as IslandSettings;
}
