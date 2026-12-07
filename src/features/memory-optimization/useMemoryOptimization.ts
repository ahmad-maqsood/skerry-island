import { useSyncExternalStore } from "react";
import { MEMORY_OPTIMIZATION_KEY, loadMemoryOptimization, saveMemoryOptimization } from "./storage";

// Shared by the island and the settings window: both read the same localStorage key, and the
// island rereads it when the other window changes it.
let current: boolean | null = null;
const listeners = new Set<() => void>();
const snapshot = () => current ??= loadMemoryOptimization();
function reread() {
  const next = loadMemoryOptimization();
  if (current === next) return;
  current = next;
  listeners.forEach((listener) => listener());
}
function onStorage(event: StorageEvent) {
  if (event.key === null || event.key === MEMORY_OPTIMIZATION_KEY) reread();
}
function subscribe(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", reread);
    document.documentElement.addEventListener("pointerenter", reread);
    reread();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", reread);
      document.documentElement.removeEventListener("pointerenter", reread);
    }
  };
}

/** Whether memory optimization is switched on now; follows the setting as either window changes it. */
export function useMemoryOptimization() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function setMemoryOptimization(enabled: boolean) {
  saveMemoryOptimization(enabled);
  reread();
}
