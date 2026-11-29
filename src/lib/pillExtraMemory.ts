import { readJson, writeJson } from "./storage.ts";

/**
 * The pill design's extras (weather, CPU usage, todo count, shelf file count) that choosing it
 * switched off, remembered so that leaving it brings them back (features/appearance/pillExtras.ts).
 */
export const PILL_TURNED_OFF_KEY = "skerry-pill-turned-off";

/**
 * Forgets one of them: called when the user switches that item on or off by hand, so their latest
 * choice stands and leaving the pill does not undo it.
 */
export function forgetPillExtra(extra: string) {
  const saved = readJson(PILL_TURNED_OFF_KEY);
  if (!Array.isArray(saved) || !saved.includes(extra)) return;
  writeJson(PILL_TURNED_OFF_KEY, saved.filter((value) => value !== extra));
}
