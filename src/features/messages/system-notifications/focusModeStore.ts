import { useSyncExternalStore } from "react";
import { atDeadline } from "../../../lib/deadline.ts";

// Whether Focus mode is on: switched by its tile on the Controls tab, read by the island, which holds
// app pop-ups meanwhile (useFocusHold). Not saved, so a restart never leaves pop-ups silently held.
let focusModeOn = false;
/** When it switches itself off, or null while it stays until switched off. */
let focusModeUntil: number | null = null;
let cancelTimer: (() => void) | null = null;
const listeners = new Set<() => void>();

/** `minutes` switches it off again by itself; without it, it stays until switched off. */
export function setFocusMode(on: boolean, minutes?: number): void {
  const until = on && minutes ? Date.now() + minutes * 60_000 : null;
  if (on === focusModeOn && until === focusModeUntil) return;
  focusModeOn = on;
  focusModeUntil = until;
  cancelTimer?.();
  cancelTimer = until === null ? null : atDeadline(until, () => setFocusMode(false));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFocusMode(): boolean {
  return useSyncExternalStore(subscribe, () => focusModeOn, () => focusModeOn);
}

export function useFocusModeUntil(): number | null {
  return useSyncExternalStore(subscribe, () => focusModeUntil, () => focusModeUntil);
}
