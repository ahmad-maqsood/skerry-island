import { readString, removeItem, writeJson } from "../../lib/storage.ts";

export type IslandPosition = {
  x: number;
  y: number;
};

export const ISLAND_POSITION_STORAGE_KEY = "skerry-position";

export function loadIslandPosition(): IslandPosition | null {
  const stored = readString(ISLAND_POSITION_STORAGE_KEY);

  if (!stored) {
    return null;
  }

  try {
    const position = JSON.parse(stored) as Partial<IslandPosition>;
    if (
      typeof position.x !== "number" ||
      typeof position.y !== "number" ||
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y)
    ) {
      return null;
    }

    return { x: Math.round(position.x), y: Math.round(position.y) };
  } catch {
    return null;
  }
}

/** Saves the position; returns false when storage is unavailable or full instead of throwing. */
export function saveIslandPosition(position: IslandPosition): boolean {
  return writeJson(ISLAND_POSITION_STORAGE_KEY, position);
}

export function clearIslandPosition() {
  removeItem(ISLAND_POSITION_STORAGE_KEY);
}
