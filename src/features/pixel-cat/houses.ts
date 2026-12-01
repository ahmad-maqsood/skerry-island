import { CAT_WIDTH, PIXEL_SIZE } from "./brain.ts";
import { HOUSE_COLUMNS } from "./houseSprites.ts";
import type { Pet } from "./petTypes.ts";

/** A house on screen: as wide as a pet, so a pet at its door covers it. */
export const HOUSE_WIDTH = HOUSE_COLUMNS * PIXEL_SIZE;

/**
 * Where a pet's left edge is when it stands in its own house's door, in floor px: the cat's house is
 * left of the floor the pets roam (which starts at 0) and the dog's is right of it (`travel` is the
 * most a pet's left edge reaches, see floorBrain.ts).
 */
export function homeX(pet: Pet, travel: number) {
  const reach = (HOUSE_WIDTH + CAT_WIDTH) / 2;
  return pet === "cat" ? -reach : travel + reach;
}
