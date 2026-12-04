import { readJson, writeJson } from "../../../lib/storage.ts";
import { applyLengths, freshTimer, normalizeFocusTimer, normalizeLengths, type FocusLengths, type FocusTimer } from "./model.ts";

export const FOCUS_TIMER_KEY = "skerry-widget-focus";
export const FOCUS_LENGTHS_KEY = "skerry-widget-focus-lengths";

export const loadFocusLengths = (): FocusLengths => normalizeLengths(readJson(FOCUS_LENGTHS_KEY));
export const saveFocusLengths = (lengths: FocusLengths) => writeJson(FOCUS_LENGTHS_KEY, lengths);

/** What is saved now; `fallback` stands in only where nothing can be read (storage unavailable). */
export const loadFocusTimer = (fallback?: FocusTimer): FocusTimer => {
  const lengths = loadFocusLengths();
  const saved = readJson(FOCUS_TIMER_KEY);
  const timer = saved === undefined ? (fallback ?? freshTimer("focus", 0, lengths)) : normalizeFocusTimer(saved, lengths);
  return applyLengths(timer, lengths);
};
export const saveFocusTimer = (timer: FocusTimer) => writeJson(FOCUS_TIMER_KEY, timer);
