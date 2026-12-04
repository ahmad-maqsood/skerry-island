import { useEffect, useSyncExternalStore } from "react";
import { getKeepAwake } from "./api.ts";

// Whether Stay awake is on, shared between the Controls tile that switches it and the island's glow.
// The tile is its only switch, so what it shows is published here; nothing is polled.
let keepAwakeOn = false;
let published = false;
const listeners = new Set<() => void>();

export function publishKeepAwake(on: boolean): void {
  published = true;
  if (on === keepAwakeOn) return;
  keepAwakeOn = on;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useKeepAwakeOn(): boolean {
  // Read once at the start: a reloaded page finds the request the app is still holding.
  useEffect(() => {
    getKeepAwake()
      .then((on) => {
        if (!published) publishKeepAwake(on);
      })
      .catch(() => {});
  }, []);
  return useSyncExternalStore(subscribe, () => keepAwakeOn);
}
