// What the dog does on its own on the open island's floor: a day as long as the cat's, in chapters
// that petScenes.ts plays while the cat is in its house. Pure data, like floorBrain.ts's routine.
import type { CatProp, Facing } from "./brain.ts";
import type { DogPose } from "./dogSprite.ts";
import type { ToyStep } from "./floorBrain.ts";

/** px per second. The dog is a little quicker than the cat all round. */
export const DOG_WALK_SPEED = 26;
export const DOG_RUN_SPEED = 130;
export const DOG_SNIFF_SPEED = 14;
export const DOG_POUNCE_SPEED = 200;
export const DOG_ZOOM_SPEED = 190;

export type DogStep = {
  pose: DogPose;
  /** Where to move, as a share of the travel; a step without it stays where it is. */
  to?: number;
  speed?: number;
  /** How long a step that does not move lasts. */
  ms?: number;
  face?: Facing;
  prop?: CatProp;
  /** The toy during this step; every step of a scene names it, and the next one has none. */
  toy?: ToyStep;
  /** The first step of a stretch of the day that can be played alone. */
  chapter?: boolean;
};

/** One round of the dog's day, then it starts over. */
export const DOG_ROUTINE: readonly DogStep[] = [
  // Wanders out, sits, and sniffs its way along the floor.
  { pose: "walk", to: 0.3, chapter: true },
  { pose: "sit", ms: 1800, face: 1 },
  { pose: "happy", ms: 1600, prop: "hearts" },
  { pose: "sniff", to: 0.5, speed: DOG_SNIFF_SPEED },
  { pose: "alert", ms: 1000, face: 1, prop: "notice" },
  { pose: "sniff", to: 0.62, speed: DOG_SNIFF_SPEED },
  { pose: "sit", ms: 1200, face: 1 },
  // A ball drops in: a play bow, a pounce that sends it rolling, a gallop after it, and a bark.
  { pose: "walk", to: 0.2, chapter: true },
  { pose: "sit", ms: 1000, face: 1, toy: { kind: "ball", at: 0.45, appear: true } },
  { pose: "alert", ms: 900, face: 1, prop: "notice", toy: { kind: "ball", at: 0.45 } },
  { pose: "bow", ms: 1400, face: 1, toy: { kind: "ball", at: 0.45 } },
  { pose: "leap", to: 0.4, speed: DOG_POUNCE_SPEED, toy: { kind: "ball", at: 0.78, speed: 150 } },
  { pose: "run", to: 0.74, speed: DOG_RUN_SPEED, toy: { kind: "ball", at: 0.78 } },
  { pose: "happy", ms: 1600, face: 1, prop: "hearts", toy: { kind: "ball", at: 0.78 } },
  { pose: "bark", ms: 1500, face: 1, prop: "bark", toy: { kind: "ball", at: 0.78, leaving: true } },
  { pose: "sit", ms: 1200, face: 1 },
  // Sniffs out a bone, carries it off, digs a hole and buries it.
  { pose: "walk", to: 0.25, chapter: true },
  { pose: "sniff", to: 0.4, speed: DOG_SNIFF_SPEED },
  { pose: "alert", ms: 900, face: 1, prop: "notice", toy: { kind: "bone", at: 0.4, appear: true } },
  { pose: "happy", ms: 1400, face: 1, prop: "hearts", toy: { kind: "bone", at: 0.4 } },
  // The bone goes along at the dog's own pace, so it looks carried.
  { pose: "walk", to: 0.7, toy: { kind: "bone", at: 0.7, speed: DOG_WALK_SPEED } },
  { pose: "dig", ms: 2000, face: 1, prop: "dirt", toy: { kind: "bone", at: 0.7 } },
  { pose: "dig", ms: 1600, face: 1, prop: "dirt", toy: { kind: "bone", at: 0.7, leaving: true } },
  { pose: "sit", ms: 1600, face: 1, prop: "hearts" },
  // Spots its own tail, chases it round, gets dizzy, then bolts end to end.
  { pose: "walk", to: 0.5, chapter: true },
  { pose: "sit", ms: 1100, face: -1 },
  { pose: "alert", ms: 800, face: -1, prop: "question" },
  { pose: "run", to: 0.42, speed: 90 },
  { pose: "run", to: 0.5, speed: 90 },
  { pose: "run", to: 0.42, speed: 90 },
  { pose: "run", to: 0.5, speed: 90 },
  { pose: "run", to: 0.42, speed: 90 },
  { pose: "sit", ms: 1800, face: 1, prop: "question" },
  { pose: "bark", ms: 1200, face: 1, prop: "bark" },
  { pose: "run", to: 0.95, speed: DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.1, speed: DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.6, speed: DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "sit", ms: 1800, face: 1 },
  // A roll on its back for a belly rub nobody is giving.
  { pose: "walk", to: 0.35, chapter: true },
  { pose: "sit", ms: 1500, face: 1 },
  { pose: "roll", ms: 3400, prop: "hearts" },
  { pose: "sit", ms: 1200, face: 1 },
  { pose: "happy", ms: 1500, prop: "hearts" },
  // Hears something far off and tells it off.
  { pose: "walk", to: 0.8, chapter: true },
  { pose: "alert", ms: 1300, face: -1, prop: "notice" },
  { pose: "bark", ms: 1500, face: -1, prop: "bark" },
  { pose: "growl", ms: 1100, face: -1 },
  { pose: "bark", ms: 1500, face: -1, prop: "bark" },
  { pose: "sit", ms: 1200, face: -1, prop: "question" },
  { pose: "sit", ms: 1000, face: 1 },
  // An itch: scratches behind the ear, cocks its head at a noise, then shakes itself off.
  { pose: "walk", to: 0.45, chapter: true },
  { pose: "sit", ms: 1000, face: 1 },
  { pose: "scratch", ms: 2400, face: 1 },
  { pose: "tilt", ms: 2600, face: -1, prop: "question" },
  { pose: "shake", ms: 1500, face: 1 },
  { pose: "happy", ms: 1300, face: 1, prop: "hearts" },
  { pose: "sit", ms: 1000, face: 1 },
  // Sits up tall and begs for a treat nobody has, then gives up with a happy wag.
  { pose: "walk", to: 0.6, chapter: true },
  { pose: "sit", ms: 1100, face: 1 },
  { pose: "beg", ms: 3000, face: 1 },
  { pose: "beg", ms: 1800, face: 1, prop: "hearts" },
  { pose: "down", ms: 1400, face: 1 },
  { pose: "happy", ms: 1400, face: 1, prop: "hearts" },
  { pose: "sit", ms: 1000, face: 1 },
  // Heads to the far end and howls at the sky, then wonders what answered.
  { pose: "walk", to: 0.9, chapter: true },
  { pose: "sit", ms: 1200, face: -1 },
  { pose: "howl", ms: 3600, face: -1, prop: "bark" },
  { pose: "alert", ms: 1200, face: -1, prop: "notice" },
  { pose: "tilt", ms: 1800, face: -1, prop: "question" },
  { pose: "sit", ms: 1200, face: 1 },
  // Balances a ball on its head, offers a paw, and sneezes.
  { pose: "walk", to: 0.55, chapter: true },
  { pose: "balance", ms: 5600, face: 1, prop: "ball" },
  { pose: "happy", ms: 1400, face: 1, prop: "hearts" },
  { pose: "wave", ms: 2300, face: 1 },
  { pose: "sneeze", ms: 1600, face: 1 },
  { pose: "shake", ms: 1100, face: 1 },
  // A long nap at the far end.
  { pose: "walk", to: 0.85, chapter: true },
  { pose: "yawn", ms: 1600, face: 1 },
  { pose: "sit", ms: 1200 },
  { pose: "down", ms: 2400 },
  { pose: "sleep", ms: 8000, prop: "snores" },
  { pose: "yawn", ms: 1600 },
  { pose: "sit", ms: 1400, face: -1 },
];
