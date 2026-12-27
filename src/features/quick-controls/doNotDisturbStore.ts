import { useSyncExternalStore } from "react";
import { atDeadline } from "../../lib/deadline.ts";
import { getDoNotDisturb, setDoNotDisturb as sendDoNotDisturb } from "./api.ts";

// Windows' Do not disturb, read by the Controls tab's tile and by the island, which shows no pop-ups
// while it is on. It is also switched from Windows, so it is read again every few seconds.
const POLL_MS = 2000;
/** When a timed Do not disturb ends, saved so that a restart of Skerry still switches it off. */
const UNTIL_KEY = "skerry-dnd-until";

/** `undefined` is not read yet, `null` cannot be read on this PC. */
let state: boolean | null | undefined;
let until = readUntil();
let cancelTimer: (() => void) | null = null;
let poll: ReturnType<typeof setInterval> | null = null;
/** Counts the switches made here, so that a read which started before one is dropped. */
let version = 0;
let sending = 0;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach((listener) => listener());

function readUntil(): number | null {
  try {
    return Number(localStorage.getItem(UNTIL_KEY)) || null;
  } catch {
    return null;
  }
}

function armTimer() {
  cancelTimer?.();
  cancelTimer = until === null ? null : atDeadline(until, () => void setDoNotDisturb(false).catch(() => {}));
}

function saveUntil(next: number | null) {
  until = next;
  try {
    if (next === null) localStorage.removeItem(UNTIL_KEY);
    else localStorage.setItem(UNTIL_KEY, String(next));
  } catch {
    // Without storage the end time lasts only as long as Skerry runs.
  }
  armTimer();
}

function refresh() {
  if (sending) return;
  const started = version;
  getDoNotDisturb()
    .then((value) => {
      if (started !== version || sending || value === state) return;
      state = value;
      // Switched off in Windows: there is nothing left to end.
      if (value === false && until !== null) saveUntil(null);
      publish();
    })
    .catch(() => {
      // Not running in the desktop app: try again next time.
    });
}

/** `minutes` switches it off again by itself; without it, it stays until switched off. */
export async function setDoNotDisturb(on: boolean, minutes?: number): Promise<void> {
  const previous = state;
  const previousUntil = until;
  version += 1;
  sending += 1;
  state = on;
  saveUntil(on && minutes ? Date.now() + minutes * 60_000 : null);
  publish();
  try {
    await sendDoNotDisturb(on);
  } catch (error) {
    state = previous;
    saveUntil(previousUntil);
    publish();
    throw error;
  } finally {
    sending -= 1;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (poll === null) {
    armTimer();
    refresh();
    poll = setInterval(refresh, POLL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size || poll === null) return;
    clearInterval(poll);
    poll = null;
    cancelTimer?.();
    cancelTimer = null;
  };
}

export function useDoNotDisturb(): boolean | null | undefined {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function useDoNotDisturbUntil(): number | null {
  return useSyncExternalStore(subscribe, () => until, () => until);
}
