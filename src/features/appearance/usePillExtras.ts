import { useCallback } from "react";
import { readJson, writeJson } from "../../lib/storage";
import { useSystemMonitor } from "../system-monitor/useSystemMonitor.ts";
import { setClockWeatherSettings, useClockWeather } from "../weather";
import { normalizePillExtras, PILL_TURNED_OFF_KEY, pillExtrasFor, type PillExtra } from "./pillExtras";
import type { IslandSettings, IslandShape } from "./types";

/**
 * Switches the pill's extras off or back on as the design changes, or all at once on "Undo".
 * Weather and the CPU usage are saved apart from the island's settings, so they are written here;
 * the rest are returned in `settings` for the caller to save.
 */
export function usePillExtras() {
  const clockWeather = useClockWeather().settings;
  const { settings: system, updateSettings: updateSystem } = useSystemMonitor(false);
  const apply = useCallback((next: IslandSettings, from: IslandShape) => {
    const { switches, turnedOff } = pillExtrasFor(from, next.islandShape, {
      weather: clockWeather.showWeather,
      cpu: system.showCollapsedChip,
      todoCount: next.showIdleTodoCount,
      shelfCount: next.shelfShowCount,
    }, normalizePillExtras(readJson(PILL_TURNED_OFF_KEY)));
    writeJson(PILL_TURNED_OFF_KEY, turnedOff);
    if (switches.weather !== clockWeather.showWeather) {
      setClockWeatherSettings({ ...clockWeather, showWeather: switches.weather });
    }
    if (switches.cpu !== system.showCollapsedChip) updateSystem({ showCollapsedChip: switches.cpu });
    return {
      turnedOff,
      settings: { ...next, showIdleTodoCount: switches.todoCount, shelfShowCount: switches.shelfCount },
    };
  }, [clockWeather, system.showCollapsedChip, updateSystem]);
  /** Switches the given extras back on while staying on the pill, and forgets them. */
  const restore = useCallback((settings: IslandSettings, extras: readonly PillExtra[]): IslandSettings => {
    writeJson(PILL_TURNED_OFF_KEY, normalizePillExtras(readJson(PILL_TURNED_OFF_KEY)).filter((extra) => !extras.includes(extra)));
    if (extras.includes("weather") && !clockWeather.showWeather) setClockWeatherSettings({ ...clockWeather, showWeather: true });
    if (extras.includes("cpu") && !system.showCollapsedChip) updateSystem({ showCollapsedChip: true });
    return {
      ...settings,
      showIdleTodoCount: extras.includes("todoCount") ? true : settings.showIdleTodoCount,
      shelfShowCount: extras.includes("shelfCount") ? true : settings.shelfShowCount,
    };
  }, [clockWeather, system.showCollapsedChip, updateSystem]);
  return { apply, restore };
}
