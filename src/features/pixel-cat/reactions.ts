// What the pets make of the PC: a hop when the charger goes in, a cheer for a finished todo, and a
// nap while the battery is low. The island window reports these (usePetReactions.ts); the bar's lane
// and the open island's floor each play them in their own time.
import type { CatProp } from "./brain.ts";
import type { PetsFrame } from "./petTypes.ts";

export type PetReaction = "charger" | "cheer";
/** The lane that plays a reaction: each plays it once. */
export type PetLaneName = "bar" | "floor";

/** One beat of a reaction, in poses both the cat and the dog have. */
export type ReactionStep = { pose: "leap" | "sit" | "happy" | "wave" | "sleep"; prop: CatProp; ms: number };

export const REACTION_STEPS: Record<PetReaction, readonly ReactionStep[]> = {
  charger: [
    { pose: "leap", prop: null, ms: 460 },
    { pose: "sit", prop: "notice", ms: 160 },
    { pose: "leap", prop: null, ms: 460 },
    { pose: "happy", prop: "hearts", ms: 1400 },
  ],
  cheer: [
    { pose: "leap", prop: null, ms: 460 },
    { pose: "wave", prop: "hearts", ms: 1900 },
    { pose: "happy", prop: "hearts", ms: 900 },
  ],
};

/** The nap on a low battery; it has no end of its own. */
export const NAP_STEP: ReactionStep = { pose: "sleep", prop: "snores", ms: 0 };

/** A lane that was away (the island open, a pop-up in the way) still plays a reaction this recent. */
export const REACTION_FRESH_MS = 15_000;
/** At or below this percentage, on battery, the pets are sleepy. */
export const LOW_BATTERY_PERCENT = 20;

let latest: { kind: PetReaction; id: number; at: number } | null = null;
let lastId = 0;
let sleepy = false;
const played: Record<PetLaneName, number> = { bar: 0, floor: 0 };
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export function reactPets(kind: PetReaction, now = Date.now()) {
  latest = { kind, id: ++lastId, at: now };
  tell();
}

export function setPetsSleepy(next: boolean) {
  if (next === sleepy) return;
  sleepy = next;
  tell();
}

export const petsSleepy = () => sleepy;

/** The reaction `lane` has still to play, if it is recent enough; asking takes it. */
export function takeReaction(lane: PetLaneName, now = Date.now()): PetReaction | null {
  if (!latest || latest.id === played[lane]) return null;
  played[lane] = latest.id;
  return now - latest.at <= REACTION_FRESH_MS ? latest.kind : null;
}

export function listenPetMood(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function lowBattery(battery: { percent: number; isPluggedIn: boolean }) {
  return !battery.isPluggedIn && battery.percent <= LOW_BATTERY_PERCENT;
}

/**
 * The floor during one beat of a reaction, from `now` (everyone standing still): a pet that is out
 * plays it, one in its house looks up from there (or sleeps on, for the nap). Toys and the dust
 * cloud are cleared away.
 */
export function floorMoodFrame(now: PetsFrame, step: ReactionStep): PetsFrame {
  const play = <T extends PetsFrame["cat"] | PetsFrame["dog"]>(pet: T): T => (pet.presence === "home"
    ? { ...pet, mood: step.pose === "sleep" ? "sleep" : "alert" }
    : { ...pet, presence: "out", pose: step.pose, prop: step.prop, moveMs: 0, arc: 0 });
  return { cat: play(now.cat), dog: play(now.dog), toy: null, fx: null };
}
