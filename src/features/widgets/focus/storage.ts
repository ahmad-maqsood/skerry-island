import { readJson, writeJson } from "../../../lib/storage.ts";
import { normalizeFocusTimer, type FocusTimer } from "./model.ts";

export const FOCUS_TIMER_KEY = "skerry-widget-focus";

export const loadFocusTimer = (): FocusTimer => normalizeFocusTimer(readJson(FOCUS_TIMER_KEY));
export const saveFocusTimer = (timer: FocusTimer) => writeJson(FOCUS_TIMER_KEY, timer);
