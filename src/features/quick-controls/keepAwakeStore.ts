import { useEffect, useSyncExternalStore } from "react";
import { atDeadline } from "../../lib/deadline.ts";
import { getKeepAwake, setKeepAwake } from "./api.ts";
import { loadKeepAwakeUntil, saveKeepAwakeUntil } from "./storage.ts";

// Whether Stay awake is on, shared between the Controls tile that switches it and the island's glow.
// The tile is its only switch, so what it shows is published here; nothing is polled. The time it
// switches itself off is kept here too, so it does so with the Controls tab closed.
let keepAwakeOn = false;
let keepAwakeUntil: number | null = null;
let cancelTimer: (() => void) | null = null;
let published = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

/** Sets when Stay awake switches itself off; null keeps it until switched off. */
export function setKeepAwakeUntil(until: number | null): void {
  if (until === keepAwakeUntil) return;
  keepAwakeUntil = until;
  saveKeepAwakeUntil(until);
  arm(until);
  emit();
}

function arm(until: number | null): void {
  cancelTimer?.();
  cancelTimer = until === null ? null : atDeadline(until, expire);
}

function expire(): void {
  setKeepAwake(false)
    .then(() => publishKeepAwake(false))
    // Windows refused: try again shortly rather than stay awake for good.
    .catch(() => {
      cancelTimer = atDeadline(Date.now() + 10_000, expire);
    });
}

export function publishKeepAwake(on: boolean): void {
  published = true;
  if (!on) setKeepAwakeUntil(null);
  if (on === keepAwakeOn) return;
  keepAwakeOn = on;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useKeepAwakeOn(): boolean {
  // Read once at the start: a reloaded page finds the request the app is still holding, and its end time.
  useEffect(() => {
    getKeepAwake()
      .then((on) => {
        if (published) return;
        const until = loadKeepAwakeUntil();
        publishKeepAwake(on);
        if (on && until !== null) setKeepAwakeUntil(until);
      })
      .catch(() => {});
  }, []);
  return useSyncExternalStore(subscribe, () => keepAwakeOn);
}

export function useKeepAwakeUntil(): number | null {
  return useSyncExternalStore(subscribe, () => keepAwakeUntil);
}
