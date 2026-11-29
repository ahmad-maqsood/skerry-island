import type { IslandShape } from "./types";

/**
 * The extras the pill design switches off when it is chosen, so it starts clean (user request
 * 2026-11-29). Each one can be switched back on, and the pill then shows it.
 */
export const PILL_EXTRAS = ["weather", "cpu", "todoCount", "shelfCount", "title"] as const;
export type PillExtra = (typeof PILL_EXTRAS)[number];
export type PillExtraSwitches = Record<PillExtra, boolean>;

/** The ones switched off by choosing the pill, remembered so that leaving it brings them back. */
export const PILL_TURNED_OFF_KEY = "skerry-pill-turned-off";

export function normalizePillExtras(value: unknown): PillExtra[] {
  return Array.isArray(value) ? PILL_EXTRAS.filter((extra) => value.includes(extra)) : [];
}

/**
 * What a change of design does to the extras: choosing the pill switches off those that are on;
 * leaving it switches back on the ones it had switched off. `switches` is what the extras should
 * be now, and `turnedOff` what to remember.
 */
export function pillExtrasFor(
  from: IslandShape,
  to: IslandShape,
  current: PillExtraSwitches,
  remembered: PillExtra[],
): { switches: PillExtraSwitches; turnedOff: PillExtra[] } {
  const switches = { ...current };
  if (from !== "pill" && to === "pill") {
    const turnedOff = PILL_EXTRAS.filter((extra) => current[extra]);
    for (const extra of turnedOff) switches[extra] = false;
    return { switches, turnedOff };
  }
  if (from === "pill" && to !== "pill") {
    for (const extra of remembered) switches[extra] = true;
    return { switches, turnedOff: [] };
  }
  return { switches, turnedOff: remembered };
}
