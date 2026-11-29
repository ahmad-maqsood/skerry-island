import { useSyncExternalStore } from "react";
import type { PillExtra } from "./pillExtras.ts";

/**
 * What the pop-up about the pill's switched-off extras lists. Kept here, not in the design row,
 * because Settings → Appearance → Reset also sends the island to the pill.
 */
let current: readonly PillExtra[] = [];
const listeners = new Set<() => void>();

function change(next: readonly PillExtra[]) {
  if (next.length === 0 && current.length === 0) return;
  current = next;
  for (const listener of listeners) listener();
}

export function showPillNotice(extras: readonly PillExtra[]) {
  change(extras);
}

export function dismissPillNotice() {
  change([]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const snapshot = () => current;

export function usePillNotice() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
