import { loadDismissed, saveDismissed } from "./storage.ts";

// One list for every part of the island, so a notification marked seen in one place goes from all.
let current: string[] | null = null;
const listeners = new Set<() => void>();

export function getDismissed(): string[] {
  current ??= loadDismissed();
  return current;
}

export function setDismissed(next: string[]) {
  current = next;
  saveDismissed(next);
  listeners.forEach((listener) => listener());
}

export function subscribeDismissed(listener: () => void) {
  // Read again when nothing was listening: storage may have changed meanwhile.
  if (listeners.size === 0) current = null;
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
