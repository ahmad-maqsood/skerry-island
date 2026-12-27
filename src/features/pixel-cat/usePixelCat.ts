import { useSyncExternalStore } from "react";
import { PIXEL_CAT_KEY, loadPixelCatSettings, savePixelCatSettings } from "./storage";
import { catStaysStill, floorCatShown, floorDogShown, pixelCatShown, type PixelCatSettings } from "./model";

// Shared by the island and the settings window: both read the same localStorage key, and the
// island rereads it when the other window changes it.
let current: PixelCatSettings | null = null;
const listeners = new Set<() => void>();
const snapshot = () => current ??= loadPixelCatSettings();
function reread() {
  const next = loadPixelCatSettings();
  if (current && current.enabled === next.enabled && current.barDog === next.barDog && current.expanded === next.expanded
    && current.stillWithSystem === next.stillWithSystem && current.dog === next.dog && current.call === next.call && current.white === next.white) return;
  current = next;
  listeners.forEach((listener) => listener());
}
function onStorage(event: StorageEvent) {
  if (event.key === null || event.key === PIXEL_CAT_KEY) reread();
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

export function usePixelCat() {
  const settings = useSyncExternalStore(subscribe, snapshot, snapshot);
  return { settings };
}

/** Whether a pet (the cat or the dog) is on the collapsed island now; `songPlaying` is whether a song is playing. */
export function usePixelCatShown(songPlaying: boolean) {
  return pixelCatShown(usePixelCat().settings, songPlaying);
}

/** Whether the cat walks the floor of the open island. */
export function usePixelCatExpanded() {
  return floorCatShown(usePixelCat().settings);
}

/** Whether the dog lives on the open island's floor too. */
export function usePixelCatDog() {
  return floorDogShown(usePixelCat().settings);
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeMotion(listener: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;

/** Whether the cats hold still now; follows the setting and Windows as either changes. */
export function usePixelCatStill() {
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, reducedMotion);
  return catStaysStill(usePixelCat().settings, reduced);
}

export function setPixelCatSettings(settings: PixelCatSettings) {
  savePixelCatSettings(settings);
  reread();
}
