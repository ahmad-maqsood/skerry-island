// What the cat does next: its own routine, and how it answers the cursor. Pure functions; the
// timers are in useCatBrain.ts.
import { PIXEL_CAT_LANE_WIDTH } from "./model.ts";
import type { CatPose } from "./sprite.ts";

/** Screen px of one sprite pixel, and the sprite's width on screen. */
export const PIXEL_SIZE = 2;
export const CAT_WIDTH = 32;
/** How far the cat's left edge can move along its lane. */
export const TRAVEL = PIXEL_CAT_LANE_WIDTH - CAT_WIDTH;

/** px per second. */
export const WALK_SPEED = 14;
export const CHASE_WALK_SPEED = 44;
export const RUN_SPEED = 110;

/** The cursor within this of the cat's middle is on the cat. */
export const REACH = 17;
/** A gap longer than this is run, not walked. */
const RUN_GAP = 30;
/** How long the cursor rests on the cat before the batting turns into a purr. */
export const PET_AFTER_MS = 700;
/** Petted this long, the purr turns into kneading. */
export const KNEAD_AFTER_MS = 3200;
/** px per second of a creeping stalk, slower than a walk. */
export const STALK_SPEED = 9;

export type Facing = 1 | -1;
export type CatProp = "notice" | "question" | "hearts" | "snores" | "yarn" | "dust" | "bark" | "dirt" | "ball" | null;

/** One frame of a pet. `P` is its pose names: the cat's by default, the dog's too (dogSprite.ts). */
export type CatFrame<P extends string = CatPose> = {
  pose: P;
  /** Where the cat's left edge is heading, in lane px, and how long it takes to get there. */
  x: number;
  moveMs: number;
  facing: Facing;
  prop: CatProp;
};

type Step = {
  pose: CatPose;
  /** Where to move, as a share of the travel; a step without it stays where it is. */
  to?: number;
  /** px per second for a move. */
  speed?: number;
  /** How long a step that does not move lasts. */
  ms?: number;
  /** The way to face for a step that does not move; a move faces where it goes. */
  face?: Facing;
  prop?: CatProp;
};

/** One round of the cat's day, then it starts over. */
export const ROUTINE: readonly Step[] = [
  { pose: "walk", to: 1 },
  { pose: "sit", ms: 2600 },
  { pose: "scratch", ms: 2400 },
  { pose: "groom", ms: 3900 },
  { pose: "sit", ms: 1100, face: -1 },
  // Wonders about something up there, then creeps up on the yarn and pounces.
  { pose: "lookup", ms: 1800, face: -1, prop: "question" },
  { pose: "stalk", to: 0.55, speed: STALK_SPEED },
  { pose: "crouch", ms: 1560, face: -1, prop: "yarn" },
  { pose: "leap", to: 0.2, speed: 75 },
  { pose: "bat", ms: 2880, prop: "yarn" },
  { pose: "walk", to: 0 },
  // Says hello, sneezes, and hides in a box that turned up.
  { pose: "wave", ms: 2100, face: 1, prop: "hearts" },
  { pose: "sneeze", ms: 1600, face: 1 },
  { pose: "sit", ms: 900 },
  { pose: "box", ms: 5600 },
  { pose: "yawn", ms: 1600, face: 1 },
  { pose: "stretch", ms: 2000 },
  { pose: "loaf", ms: 2200 },
  { pose: "knead", ms: 3200, prop: "hearts" },
  { pose: "loaf", ms: 1800 },
  { pose: "sleep", ms: 7000, prop: "snores" },
  { pose: "yawn", ms: 1600 },
  { pose: "sit", ms: 1500 },
  // Startled by nothing at all, then a sudden dash there and back.
  { pose: "arch", ms: 1100, prop: "notice" },
  { pose: "run", to: 1, speed: RUN_SPEED },
  { pose: "run", to: 0.1, speed: RUN_SPEED },
  { pose: "run", to: 0.7, speed: RUN_SPEED },
  { pose: "sit", ms: 1800 },
  { pose: "walk", to: 0 },
  { pose: "sit", ms: 1400, face: 1 },
];

/** Where the routine picks up after the cursor leaves: sitting, then on with the next step. */
export const RESUME_STEP = ROUTINE.length - 1;

const moveTime = (from: number, to: number, speed: number) => Math.round((Math.abs(to - from) / speed) * 1000);
const towards = (from: number, to: number, facing: Facing): Facing => (to > from ? 1 : to < from ? -1 : facing);

/** The frame for step `index` from where the cat is now, and how long it lasts. */
export function routineFrame(index: number, x: number, facing: Facing): { frame: CatFrame; holdMs: number } {
  const step = ROUTINE[index % ROUTINE.length];
  const target = step.to === undefined ? x : step.to * TRAVEL;
  const moveMs = moveTime(x, target, step.speed ?? WALK_SPEED);
  return {
    frame: {
      pose: step.pose,
      x: target,
      moveMs,
      facing: step.to === undefined ? step.face ?? facing : towards(x, target, facing),
      prop: step.prop ?? null,
    },
    holdMs: step.to === undefined ? step.ms ?? 1000 : moveMs,
  };
}

/** A cat that followed the cursor out of its lane runs back to the start of it. */
export function homeFrame(x: number): CatFrame | null {
  return x < 0 ? { pose: "run", x: 0, moveMs: moveTime(x, 0, RUN_SPEED), facing: 1, prop: null } : null;
}

/** Where a straight move from `from` has got to after `elapsedMs`. */
export function positionAt(from: number, to: number, moveMs: number, elapsedMs: number) {
  if (moveMs <= 0 || elapsedMs >= moveMs) return to;
  return from + (to - from) * Math.max(0, elapsedMs / moveMs);
}

/**
 * How the cat answers the cursor at `cursorX` (lane px; it may be off either end), from where it
 * is: far away it runs over, nearer it walks, on the cat it swats at the cursor, and a cursor
 * resting there (`stillMs`) is petting, so it purrs, and after a while it kneads. As far as it can
 * go it sits and watches.
 * `minX` is how far left of its lane it may follow (zero or less, see room.ts), `maxX` how far right.
 */
export function cursorFrame(cursorX: number, x: number, facing: Facing, stillMs: number, minX = 0, maxX = TRAVEL): CatFrame {
  const gap = cursorX - (x + CAT_WIDTH / 2);
  const look: Facing = Math.abs(gap) < 3 ? facing : gap > 0 ? 1 : -1;
  const stay = { x, moveMs: 0, facing: look };
  if (Math.abs(gap) <= REACH) {
    if (stillMs >= KNEAD_AFTER_MS) return { ...stay, pose: "knead", prop: "hearts" };
    return stillMs >= PET_AFTER_MS ? { ...stay, pose: "happy", prop: "hearts" } : { ...stay, pose: "bat", prop: null };
  }
  const target = Math.min(maxX, Math.max(minX, cursorX - CAT_WIDTH / 2));
  if (Math.abs(target - x) < 1) return { ...stay, pose: "alert", prop: null };
  const run = Math.abs(target - x) > RUN_GAP;
  return {
    pose: run ? "run" : "walk",
    x: target,
    moveMs: moveTime(x, target, run ? RUN_SPEED : CHASE_WALK_SPEED),
    facing: look,
    prop: null,
  };
}
