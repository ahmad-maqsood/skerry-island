import { useSyncExternalStore } from "react";

// Whether Focus mode is on: switched by its tile on the Controls tab, read by the island, which holds
// app pop-ups meanwhile (useFocusHold). Not saved, so a restart never leaves pop-ups silently held.
let focusModeOn = false;
const listeners = new Set<() => void>();

export function setFocusMode(on: boolean): void {
  if (on === focusModeOn) return;
  focusModeOn = on;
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
