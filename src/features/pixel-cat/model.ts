/** Who comes when the cursor calls on the open island's floor. */
export type PixelCatCall = "cat" | "dog" | "both";
const CALLS: readonly PixelCatCall[] = ["cat", "dog", "both"];

export type PixelCatSettings = {
  /** The cat on the collapsed island, in the clock's place. Never on together with `barDog`. */
  enabled: boolean;
  /** The dog on the collapsed island, in the clock's place. Never on together with `enabled`: one pet takes the bar. */
  barDog: boolean;
  /** The cat on the floor of the open island, on every tab. Its own switch, whatever the bar shows. */
  expanded: boolean;
  /** Hold both cats still while Windows asks for less motion. Off: they move whatever Windows says. */
  stillWithSystem: boolean;
  /** The dog on the open island's floor, with its house, with or without the cat (`expanded`). */
  dog: boolean;
  /** Who answers the cursor on the floor: the cat, the dog or both together. */
  call: PixelCatCall;
  /** Both pets in a white coat instead of ginger and tan. */
  white: boolean;
};

/** The pet that takes the collapsed bar's lane. */
export type BarPet = "cat" | "dog";

/** Room the cat walks in, in px before island scaling; the island grows by this much while it is on. */
export const PIXEL_CAT_LANE_WIDTH = 112;
/** The widest collapsed island the native window accepts (geometry.rs). */
const MAX_ISLAND_WIDTH = 480;
/** Gap the bar puts between the cat's lane and its neighbours. */
const LANE_GAP = 8;

/**
 * What a fresh install starts with: the cat is on the collapsed bar (and the time off, see
 * weather/model.ts), while the cat and the dog on the open island's floor are off, as they keep
 * animating for as long as the island is open. Settings saved by an older version are not touched:
 * a missing `enabled` still reads as off, while a missing `expanded` or `dog` reads as on, as those
 * switches are new.
 */
export const FIRST_LAUNCH_PIXEL_CAT: PixelCatSettings = { enabled: true, barDog: false, expanded: false, stillWithSystem: false, dog: false, call: "both", white: false };

export function normalizePixelCatSettings(value: unknown): PixelCatSettings {
  const item = value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const call = CALLS.find((choice) => choice === item.call) ?? "both";
  const enabled = item.enabled === true;
  // The bar has room for one pet: if a stored value ever has both on, the cat keeps it.
  return { enabled, barDog: !enabled && item.barDog === true, expanded: item.expanded !== false, stillWithSystem: item.stillWithSystem === true, dog: item.dog !== false, call, white: item.white === true };
}

/**
 * Whether the cats hold still. Windows' "Animation effects" switch (the reduced motion query) is
 * often off for speed, which left the cats looking broken, so on its own it does not stop them:
 * the user also has to ask the cats to follow it.
 */
export function catStaysStill(settings: PixelCatSettings, reducedMotion: boolean) {
  return settings.stillWithSystem && reducedMotion;
}

/** Which pet is on the collapsed bar by its own switch, if any: the cat, the dog or neither. */
export function barPetOf(settings: Pick<PixelCatSettings, "enabled" | "barDog">): BarPet | null {
  if (settings.enabled) return "cat";
  return settings.barDog ? "dog" : null;
}

/** Whether a pet is on the island now: the cat or the dog switched on, and no song playing (the song gets the bar). */
export function pixelCatShown(settings: Pick<PixelCatSettings, "enabled" | "barDog">, songPlaying: boolean) {
  return barPetOf(settings) !== null && !songPlaying;
}

/** Whether the cat walks the floor of the open island: its own switch, apart from the bar's pet and the clock. */
export function floorCatShown(settings: PixelCatSettings) {
  return settings.expanded;
}

/** Whether the dog lives on the open island's floor: its own switch, whether or not the cat is there. */
export function floorDogShown(settings: Pick<PixelCatSettings, "dog">) {
  return settings.dog;
}

/**
 * The collapsed width with the cat's lane added to `width`, kept within what the window accepts and
 * never below `minimum`, the room the measured status icons need (useCollapsedStatusWidth).
 */
export function pixelCatWidth(width: number, minimum = 0) {
  return Math.min(MAX_ISLAND_WIDTH, Math.max(minimum, Math.ceil(width + PIXEL_CAT_LANE_WIDTH + LANE_GAP)));
}

/**
 * The cat (or the dog) takes the clock's place on the bar, so the clock's slot has to stay on the island even
 * when Settings → Collapsed island moved the clock off it.
 */
export function slotsHiddenWithCat<T extends string>(hidden: readonly T[], catOn: boolean): readonly T[] {
  return catOn ? hidden.filter((slot) => slot !== "clock") : hidden;
}

/**
 * The cat's lane is a fixed block, so any status icon (files, music) arranged before the clock's
 * slot would sit in the middle of the bar with the empty lane to its right. With the cat on, its
 * lane moves up to just after the text, and those icons gather at the right edge instead.
 * A clock slot the user placed before the text, or a bar with no text, is left as arranged.
 */
export function catBesideText<T extends string>(layout: readonly T[], clockSlot: T, textSlot: T): readonly T[] {
  const text = layout.indexOf(textSlot);
  const clock = layout.indexOf(clockSlot);
  if (text < 0 || clock < 0 || clock < text) return layout;
  return [...layout.slice(0, text + 1), clockSlot, ...layout.slice(text + 1).filter((slot) => slot !== clockSlot)];
}
