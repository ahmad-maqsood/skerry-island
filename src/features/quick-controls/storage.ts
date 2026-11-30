import { readJson, writeJson } from "../../lib/storage.ts";
import { DEFAULT_CONTROLS_SETTINGS, type ControlsSettings } from "./types.ts";

export const QUICK_CONTROLS_LAST_KEY = "skerry-quick-controls-last";
export const CONTROLS_SETTINGS_KEY = "skerry-controls-settings";

/** The last volume and brightness readings, so the sliders can show at once after a restart. */
export type LastReadings = { volume: number | null; brightness: number | null };

const percentOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : null;

export function normalizeLastReadings(raw: unknown): LastReadings {
  if (typeof raw !== "object" || raw === null) return { volume: null, brightness: null };
  const record = raw as Record<string, unknown>;
  return { volume: percentOrNull(record.volume), brightness: percentOrNull(record.brightness) };
}

export function loadLastReadings(): LastReadings {
  return normalizeLastReadings(readJson(QUICK_CONTROLS_LAST_KEY));
}

export function saveLastReadings(readings: LastReadings): void {
  writeJson(QUICK_CONTROLS_LAST_KEY, normalizeLastReadings(readings));
}

/** Saved Controls settings read back: a missing or unknown field keeps its default, only an explicit false hides a control. */
export function normalizeControlsSettings(raw: unknown): ControlsSettings {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const shown = (key: keyof ControlsSettings) => (record[key] === false ? false : DEFAULT_CONTROLS_SETTINGS[key]);
  return {
    showWifi: shown("showWifi"),
    showBluetooth: shown("showBluetooth"),
    showNightLight: shown("showNightLight"),
    showMute: shown("showMute"),
    showBatterySaver: shown("showBatterySaver"),
    showBattery: shown("showBattery"),
    showPowerMode: shown("showPowerMode"),
  };
}

export function loadControlsSettings(): ControlsSettings {
  return normalizeControlsSettings(readJson(CONTROLS_SETTINGS_KEY));
}

export function saveControlsSettings(settings: ControlsSettings): void {
  writeJson(CONTROLS_SETTINGS_KEY, normalizeControlsSettings(settings));
}
