import { readJson, writeJson } from "../../lib/storage.ts";
import { normalizeTiles, resolveTiles, type TileId } from "./controlsLayout.ts";
import type { ControlsSettings } from "./types.ts";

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

/** The switches of the first Controls settings, one per tile, all on by default. */
const LEGACY_TILE_KEYS: readonly [string, TileId][] = [
  ["showWifi", "wifi"],
  ["showBluetooth", "bluetooth"],
  ["showNightLight", "nightLight"],
  ["showBatterySaver", "batterySaver"],
  ["showMute", "mute"],
  ["showBattery", "battery"],
];

/** Saved before tiles could be picked: if any was switched off, the default tiles without those. */
function tilesFromLegacy(record: Record<string, unknown>): TileId[] | null {
  const hidden = new Set(LEGACY_TILE_KEYS.filter(([key]) => record[key] === false).map(([, tile]) => tile));
  return hidden.size === 0 ? null : resolveTiles(null, new Set()).filter((tile) => !hidden.has(tile));
}

/** Saved Controls settings read back: only an explicit false hides a slider or the power mode bar. */
export function normalizeControlsSettings(raw: unknown): ControlsSettings {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const tiles = Array.isArray(record.tiles) ? normalizeTiles(record.tiles) : record.tiles === null ? null : tilesFromLegacy(record);
  return {
    tiles,
    showBrightness: record.showBrightness !== false,
    showVolume: record.showVolume !== false,
    showPowerMode: record.showPowerMode !== false,
  };
}

export function loadControlsSettings(): ControlsSettings {
  return normalizeControlsSettings(readJson(CONTROLS_SETTINGS_KEY));
}

export function saveControlsSettings(settings: ControlsSettings): void {
  writeJson(CONTROLS_SETTINGS_KEY, normalizeControlsSettings(settings));
}

/** Session storage: it survives a reload of the page, but not a restart, which ends Stay awake anyway. */
const KEEP_AWAKE_UNTIL_KEY = "skerry-keep-awake-until";

export function loadKeepAwakeUntil(): number | null {
  try {
    const until = Number(sessionStorage.getItem(KEEP_AWAKE_UNTIL_KEY));
    return Number.isFinite(until) && until > 0 ? until : null;
  } catch {
    return null;
  }
}

export function saveKeepAwakeUntil(until: number | null): void {
  try {
    if (until === null) sessionStorage.removeItem(KEEP_AWAKE_UNTIL_KEY);
    else sessionStorage.setItem(KEEP_AWAKE_UNTIL_KEY, String(until));
  } catch {
    // No storage: a reload then leaves Stay awake on until switched off.
  }
}
