import { readJson, writeJson } from "../../../lib/storage.ts";
import { freshTimer, normalizeFocusTimer, type FocusTimer } from "./model.ts";

export const FOCUS_TIMER_KEY = "skerry-widget-focus";

/** What is saved now; `fallback` stands in only where nothing can be read (storage unavailable). */
export const loadFocusTimer = (fallback?: FocusTimer): FocusTimer => {
  const saved = readJson(FOCUS_TIMER_KEY);
  return saved === undefined ? (fallback ?? freshTimer()) : normalizeFocusTimer(saved);
};
export const saveFocusTimer = (timer: FocusTimer) => writeJson(FOCUS_TIMER_KEY, timer);
