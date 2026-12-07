/**
 * Memory optimization is off unless it was switched on: only a stored `true` reads as on, so a
 * missing, corrupt or legacy value never turns features off by surprise.
 */
export function normalizeMemoryOptimization(value: unknown): boolean {
  return value === true;
}

/**
 * Whether the cat and the dog may walk the floor of the open island. Memory optimization hides
 * them (they animate for as long as the island is open) without touching their own switches, so
 * they come back as they were when it is switched off.
 */
export function floorPetsAllowed(memoryOptimization: boolean): boolean {
  return !memoryOptimization;
}
