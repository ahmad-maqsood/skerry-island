/** Which tiles the Controls tab shows, and in what order. Pure, so the unit tests load it. */

/**
 * Every tile there is, in the order the default picks them. Each one acts from the island itself:
 * none of them only opens a page of Windows Settings.
 */
export const TILE_IDS = [
  "wifi",
  "bluetooth",
  "nightLight",
  "batterySaver",
  "mute",
  "battery",
  "keepAwake",
  "darkMode",
  "doNotDisturb",
  "micMute",
  "screenshot",
  "screenOff",
  "lock",
  "alwaysDisplay",
  "music",
] as const;

export type TileId = (typeof TILE_IDS)[number];

/** Three rows of three: how many tiles show until the user picks their own. */
export const DEFAULT_TILE_COUNT = 9;

/** Three rows of three: what one page of the grid holds. */
export const TILES_PER_PAGE = 9;

/** The grid's pages, in order. There is always at least one, so an empty grid still draws. */
export function tilePages(tiles: readonly TileId[]): TileId[][] {
  const count = Math.max(1, Math.ceil(tiles.length / TILES_PER_PAGE));
  return Array.from({ length: count }, (_, page) => tiles.slice(page * TILES_PER_PAGE, (page + 1) * TILES_PER_PAGE));
}

const isTileId = (value: unknown): value is TileId => (TILE_IDS as readonly unknown[]).includes(value);

/** A saved tile list read back: unknown and repeated entries dropped. */
export function normalizeTiles(value: readonly unknown[]): TileId[] {
  // "Focus mode" became "Do not disturb": a saved list keeps it in its place.
  const items = value.map((item) => (item === "focusMode" ? "doNotDisturb" : item));
  return items.filter((item, index): item is TileId => isTileId(item) && items.indexOf(item) === index);
}

/**
 * The tiles to show: the user's list, or until they have one (`null`) the first that this PC can
 * use, so a desktop PC gets other tiles where a laptop has its battery ones. A tile this PC cannot
 * use never shows.
 */
export function resolveTiles(saved: readonly TileId[] | null, unavailable: ReadonlySet<TileId>): TileId[] {
  const usable = (saved ?? TILE_IDS).filter((id) => !unavailable.has(id));
  return saved === null ? usable.slice(0, DEFAULT_TILE_COUNT) : usable;
}

/**
 * The list to save after the user changed the tiles on screen to `shown`. Tiles of theirs that this
 * PC cannot use right now (a removed Bluetooth adapter, settings moved to another PC) are kept at
 * the end, so they come back where they can.
 */
export function tilesToSave(saved: readonly TileId[] | null, shown: readonly TileId[], unavailable: ReadonlySet<TileId>): TileId[] {
  return [...shown, ...(saved ?? []).filter((id) => unavailable.has(id) && !shown.includes(id))];
}

/** What each hardware reading says: `undefined` is not read yet, `null` is "this PC has none". */
export type TileReadings = {
  radios: { wifi: boolean | null; bluetooth: boolean | null } | null | undefined;
  nightLight: boolean | null | undefined;
  battery: object | null | undefined;
  muted: boolean | null | undefined;
  micMuted: boolean | null | undefined;
  darkMode: boolean | null | undefined;
  doNotDisturb: boolean | null | undefined;
};

/** The tiles this PC cannot use. A reading not in yet rules nothing out. */
export function unavailableTiles(readings: TileReadings): Set<TileId> {
  const missing: [TileId, boolean][] = [
    ["wifi", readings.radios?.wifi === null],
    ["bluetooth", readings.radios?.bluetooth === null],
    ["nightLight", readings.nightLight === null],
    ["batterySaver", readings.battery === null],
    ["battery", readings.battery === null],
    ["mute", readings.muted === null],
    ["micMute", readings.micMuted === null],
    ["darkMode", readings.darkMode === null],
    ["doNotDisturb", readings.doNotDisturb === null],
  ];
  return new Set(missing.filter(([, gone]) => gone).map(([id]) => id));
}
