/** What the native side reports about the pixels behind the widget. Mirrors Backdrop in src-tauri/src/widgets/backdrop.rs. */
export type WidgetBackdrop = {
  washesLight: number;
  swallowsDark: number;
};

/** `shadow` is the soft halo and `edge` the tight outline, both in the tone opposite the ink. */
export type WidgetInk = { color: string; shadow: string; edge: string };

type Rgb = [number, number, number];

const DARK_COLOR = "#141418";
const LIGHT_COLOR = "#fafafc";

const LIGHT_HALO = { shadow: "0 1px 6px rgba(0, 0, 0, 0.6)", edge: "rgba(0, 0, 0, 0.55)" };
const DARK_HALO = { shadow: "0 1px 6px rgba(255, 255, 255, 0.65)", edge: "rgba(255, 255, 255, 0.6)" };

const LIGHT_INK: WidgetInk = { color: LIGHT_COLOR, ...LIGHT_HALO };
const DARK_INK: WidgetInk = { color: DARK_COLOR, ...DARK_HALO };

/** Used until the first look at the desktop, and where the desktop cannot be read. */
export const FALLBACK_INK = LIGHT_INK;

/**
 * Dark ink needs a backdrop that is clearly light: most of it too bright for light ink, and very
 * little of it dark. The wider limits for keeping it stop a video near the line from flickering.
 */
const TAKE_DARK = { washesLight: 0.55, swallowsDark: 0.15 };
const KEEP_DARK = { washesLight: 0.4, swallowsDark: 0.25 };

function linear(channel: number) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminanceOf([r, g, b]: Rgb) {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * The widget's colour for a backdrop: near-white, or near-black where the backdrop is clearly
 * light. Never a tint from the wallpaper. `shown` is the ink on the widget now.
 */
export function pickInk(backdrop: WidgetBackdrop | null, shown: WidgetInk = LIGHT_INK): WidgetInk {
  if (!backdrop || !finite(backdrop.washesLight) || !finite(backdrop.swallowsDark)) return FALLBACK_INK;
  const limits = shown.color.toLowerCase() === DARK_COLOR ? KEEP_DARK : TAKE_DARK;
  return backdrop.washesLight >= limits.washesLight && backdrop.swallowsDark <= limits.swallowsDark ? DARK_INK : LIGHT_INK;
}

/** The automatic ink saved last time. Anything else, such as an older version's tint, reads as light. */
export function savedInk(color: string | null): WidgetInk {
  return color?.toLowerCase() === DARK_COLOR ? DARK_INK : LIGHT_INK;
}

/** How far apart (per channel, 0 to 255) two colours may be and still count as the same. */
const SAME_WITHIN = 24;

export function isSameInk(a: WidgetInk, b: WidgetInk) {
  return [1, 3, 5].every((start) =>
    Math.abs(parseInt(a.color.slice(start, start + 2), 16) - parseInt(b.color.slice(start, start + 2), 16)) <= SAME_WITHIN);
}

/** The colour on show, and one that has been seen once and waits to be seen again. */
export type InkState = { shown: WidgetInk; pending: WidgetInk | null };

/**
 * One more look at the desktop. A change to light ink, the safer one, is shown at once. Any other
 * change is shown only when two looks in a row agree on it, so a passing bright scene of a video
 * wallpaper, or a window still animating away, does not turn the widget dark. Small drifts keep
 * the colour on show.
 */
export function settleInk({ shown, pending }: InkState, next: WidgetInk): InkState {
  if (isSameInk(next, shown)) return { shown, pending: null };
  if (next === LIGHT_INK || (pending && isSameInk(next, pending))) return { shown: next, pending: null };
  return { shown, pending: next };
}

/** The user's own colour (`#RRGGBB`), drawn exactly as picked; only the halo is chosen for it. */
export function customInk(color: string): WidgetInk {
  const rgb = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)) as Rgb;
  // A light colour gets the dark halo and a dark one the light halo, so either keeps an edge.
  return { color, ...(luminanceOf(rgb) > 0.4 ? LIGHT_HALO : DARK_HALO) };
}
