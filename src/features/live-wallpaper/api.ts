import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";

// Mirrors STATUS_EVENT in src-tauri/src/live_wallpaper/mod.rs.
export const LIVE_WALLPAPER_STATUS_EVENT = "live-wallpaper-status";

/** These three mirror Fit, Settings and Status in src-tauri/src/live_wallpaper/model.rs. */
export type LiveWallpaperFit = "fill" | "fit";
/** How long the desktop stays hidden before the video is closed to free its memory. */
export type LiveWallpaperUnloadAfter = "minute" | "threeMinutes" | "tenMinutes" | "never";
export type LiveWallpaperSettings = {
  enabled: boolean;
  path: string;
  fit: LiveWallpaperFit;
  pauseOnBattery: boolean;
  unloadAfter: LiveWallpaperUnloadAfter;
};
export type LiveWallpaperStatus =
  | { kind: "off" | "noVideo" | "starting" | "playing" | "paused" | "pausedPower" }
  | { kind: "error"; message: string };

export type LiveWallpaperState = { settings: LiveWallpaperSettings; status: LiveWallpaperStatus };

/** Live wallpapers to download, shown and opened from Settings. */
export const LIVE_WALLPAPER_DOWNLOADS_URL = "https://archive.org/details/live-wallpapers_202611";

/** Opens the download page: in the system browser in the app, in a new tab outside it. */
export async function openLiveWallpaperDownloads() {
  if (isTauri()) await openUrl(LIVE_WALLPAPER_DOWNLOADS_URL);
  else window.open(LIVE_WALLPAPER_DOWNLOADS_URL, "_blank", "noopener,noreferrer");
}

export function getLiveWallpaper() {
  return invoke<LiveWallpaperState>("get_live_wallpaper");
}

export function setLiveWallpaper(settings: LiveWallpaperSettings) {
  return invoke<LiveWallpaperState>("set_live_wallpaper", { settings });
}

/** The chosen video's path, or null when the picker is cancelled. */
export function pickLiveWallpaperVideo(title: string) {
  return invoke<string | null>("pick_live_wallpaper_video", { title });
}

export function listenLiveWallpaperStatus(handler: (status: LiveWallpaperStatus) => void): Promise<UnlistenFn> {
  if (!isTauri()) return Promise.resolve(() => {});
  return listen<LiveWallpaperStatus>(LIVE_WALLPAPER_STATUS_EVENT, ({ payload }) => handler(payload));
}
