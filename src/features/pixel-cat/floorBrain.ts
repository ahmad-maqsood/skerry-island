// What the cat does on the floor of the open island: a longer day than on the collapsed bar, with
// room to run, pounce in high arcs and play with a butterfly, a mouse and a ball of yarn. Pure
// functions; the timers are in useFloorCat.ts. The cursor rules are the bar's (brain.ts), over the
// floor's wider travel.
import { cursorFrame, type CatFrame, type CatProp, type Facing } from "./brain.ts";
import type { ToyKind } from "./floorSprites.ts";
import type { CatPose } from "./sprite.ts";

/** px per second. The floor is about 450px wide, so everything is quicker than on the bar's lane. */
export const FLOOR_WALK_SPEED = 22;
export const FLOOR_CHASE_SPEED = 120;
export const FLOOR_POUNCE_SPEED = 210;
export const FLOOR_ZOOM_SPEED = 190;
/** Creeping up on something: slower than a stroll. */
export const FLOOR_STALK_SPEED = 16;

/** A toy's left edge sits this far beyond the cat's at the same share of the travel: just ahead of its nose. */
const TOY_OFFSET = 18;
/** px per second a toy moves unless its step says otherwise. */
const TOY_SPEED: Record<ToyKind, number> = { mouse: 90, butterfly: 45, yarn: 100, dot: 240, feather: 30, ball: 170, bone: 50 };
/** How long a toy takes to fade or flit away; the step that sends it off lasts at least this long. */
export const TOY_LEAVE_MS = 800;
/** A pounce's arc is a share of its length, within these heights in px. */
const MIN_ARC = 8;
const MAX_ARC = 26;
const ARC_SHARE = 0.16;

export type ToyFrame = {
  kind: ToyKind;
  /** Left edge in floor px, where it is heading, and how long it takes to get there. */
  x: number;
  moveMs: number;
  facing: Facing;
  /** On its way out: a butterfly flits up and away, the others fade. */
  leaving: boolean;
};

export type FloorFrame = CatFrame & {
  /** How high the pounce goes in px, while the pose is a leap. */
  arc: number;
  toy: ToyFrame | null;
};

export type ToyStep = {
  kind: ToyKind;
  /** Where the toy is heading, as a share of the travel. */
  at: number;
  speed?: number;
  /** The toy shows up at `at` in one go instead of arriving from where it was. */
  appear?: boolean;
  leaving?: boolean;
};

export type FloorStep = {
  pose: CatPose;
  /** Where to move, as a share of the travel; a step without it stays where it is. */
  to?: number;
  speed?: number;
  /** How long a step that does not move lasts. */
  ms?: number;
  face?: Facing;
  prop?: CatProp;
  /** The toy on the floor during this step; every step of a scene names it, and the next one has none. */
  toy?: ToyStep;
  /** The first step of a stretch of the day (a toy scene, a nap) that can be played alone, see petScenes.ts. */
  chapter?: boolean;
};

/** One round of the cat's day on the floor, then it starts over. */
export const FLOOR_ROUTINE: readonly FloorStep[] = [
  // Strolls out and settles in.
  { pose: "walk", to: 0.3, chapter: true },
  { pose: "sit", ms: 2400 },
  { pose: "scratch", ms: 2400 },
  { pose: "groom", ms: 3600 },
  { pose: "sit", ms: 1000, face: 1 },
  // A butterfly drifts in: it watches, stalks it, pounces, and the butterfly flits away.
  { pose: "walk", to: 0.5, chapter: true },
  { pose: "sit", ms: 1200, face: 1, toy: { kind: "butterfly", at: 0.9, appear: true } },
  { pose: "alert", ms: 1300, face: 1, prop: "notice", toy: { kind: "butterfly", at: 0.8 } },
  { pose: "crouch", ms: 1560, face: 1, toy: { kind: "butterfly", at: 0.78 } },
  { pose: "leap", to: 0.73, speed: FLOOR_POUNCE_SPEED, toy: { kind: "butterfly", at: 0.8, leaving: true } },
  { pose: "sit", ms: 1800, face: 1 },
  // High pounces across the floor, then startled by nothing at all and a dash from end to end
  // kicking up dust.
  { pose: "walk", to: 0.15, chapter: true },
  { pose: "crouch", ms: 1400, face: 1 },
  { pose: "leap", to: 0.55, speed: FLOOR_POUNCE_SPEED },
  { pose: "sit", ms: 900, face: 1 },
  { pose: "crouch", ms: 1000, face: 1 },
  { pose: "leap", to: 0.95, speed: FLOOR_POUNCE_SPEED },
  { pose: "sit", ms: 1100, face: -1 },
  { pose: "arch", ms: 1000, prop: "notice" },
  { pose: "run", to: 0, speed: FLOOR_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.85, speed: FLOOR_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.3, speed: FLOOR_ZOOM_SPEED, prop: "dust" },
  { pose: "sit", ms: 2200, face: 1 },
  // Rolls on its back, paws in the air.
  { pose: "walk", to: 0.5, chapter: true },
  { pose: "roll", ms: 3400, prop: "hearts" },
  { pose: "sit", ms: 1400, face: 1 },
  // A mouse peeks out of its hole at the far end, nibbles, and bolts when the cat comes.
  { pose: "walk", to: 0.2, chapter: true },
  { pose: "sit", ms: 1100, face: 1, toy: { kind: "mouse", at: 1, appear: true } },
  { pose: "alert", ms: 900, face: 1, prop: "notice", toy: { kind: "mouse", at: 0.62 } },
  { pose: "crouch", ms: 1500, face: 1, toy: { kind: "mouse", at: 0.62 } },
  { pose: "run", to: 0.5, speed: FLOOR_CHASE_SPEED, toy: { kind: "mouse", at: 1, speed: 150 } },
  { pose: "run", to: 0.93, speed: FLOOR_CHASE_SPEED, toy: { kind: "mouse", at: 1 } },
  { pose: "bat", ms: 1800, face: 1, toy: { kind: "mouse", at: 1, leaving: true } },
  { pose: "sit", ms: 1500, face: 1 },
  // A ball of yarn: crouch, kick it across the floor, chase it down, swat it, purr.
  { pose: "walk", to: 0.3, chapter: true },
  { pose: "sit", ms: 900, face: 1, toy: { kind: "yarn", at: 0.46, appear: true } },
  { pose: "crouch", ms: 1300, face: 1, toy: { kind: "yarn", at: 0.46 } },
  { pose: "leap", to: 0.38, speed: FLOOR_POUNCE_SPEED, toy: { kind: "yarn", at: 0.8, speed: 150 } },
  { pose: "run", to: 0.74, speed: FLOOR_CHASE_SPEED, toy: { kind: "yarn", at: 0.8 } },
  { pose: "bat", ms: 1800, face: 1, toy: { kind: "yarn", at: 0.8 } },
  { pose: "happy", ms: 1700, face: 1, prop: "hearts", toy: { kind: "yarn", at: 0.8, leaving: true } },
  // A red dot skitters over the floor: the cat creeps up, pounces, chases it back and forth, and is
  // left wondering where it went.
  { pose: "walk", to: 0.1, chapter: true },
  { pose: "sit", ms: 1000, face: 1, toy: { kind: "dot", at: 0.5, appear: true } },
  { pose: "alert", ms: 900, face: 1, prop: "notice", toy: { kind: "dot", at: 0.5 } },
  { pose: "stalk", to: 0.22, speed: FLOOR_STALK_SPEED, toy: { kind: "dot", at: 0.5 } },
  { pose: "crouch", ms: 1300, face: 1, toy: { kind: "dot", at: 0.5 } },
  { pose: "leap", to: 0.46, speed: FLOOR_POUNCE_SPEED, toy: { kind: "dot", at: 0.8 } },
  { pose: "run", to: 0.76, speed: FLOOR_CHASE_SPEED, toy: { kind: "dot", at: 0.3 } },
  { pose: "alert", ms: 700, face: -1, prop: "notice", toy: { kind: "dot", at: 0.3 } },
  { pose: "run", to: 0.36, speed: FLOOR_CHASE_SPEED, toy: { kind: "dot", at: 0.3 } },
  { pose: "bat", ms: 1500, face: -1, toy: { kind: "dot", at: 0.3 } },
  { pose: "lookup", ms: 1800, face: -1, prop: "question", toy: { kind: "dot", at: 0.3, leaving: true } },
  { pose: "sit", ms: 1200, face: -1 },
  // A feather drifts down: the cat watches it sway, creeps up, bats it away and purrs.
  { pose: "walk", to: 0.25, chapter: true },
  { pose: "sit", ms: 900, face: 1, toy: { kind: "feather", at: 0.62, appear: true } },
  { pose: "lookup", ms: 1600, face: 1, prop: "question", toy: { kind: "feather", at: 0.58, speed: 18 } },
  { pose: "stalk", to: 0.35, speed: FLOOR_STALK_SPEED, toy: { kind: "feather", at: 0.55, speed: 12 } },
  { pose: "crouch", ms: 1200, face: 1, toy: { kind: "feather", at: 0.55 } },
  { pose: "leap", to: 0.52, speed: FLOOR_POUNCE_SPEED, toy: { kind: "feather", at: 0.55 } },
  { pose: "bat", ms: 2000, face: 1, toy: { kind: "feather", at: 0.7, speed: 60 } },
  { pose: "happy", ms: 1500, face: 1, prop: "hearts", toy: { kind: "feather", at: 0.7, leaving: true } },
  // Hides in a box, peeks out, waves, and sneezes from the dust in there.
  { pose: "walk", to: 0.55, chapter: true },
  { pose: "box", ms: 8400 },
  { pose: "wave", ms: 2100, face: 1, prop: "hearts" },
  { pose: "sneeze", ms: 1600, face: 1 },
  { pose: "sit", ms: 1200, face: 1 },
  // A long nap at the far end, after a little kneading.
  { pose: "walk", to: 0.1, chapter: true },
  { pose: "yawn", ms: 1600, face: 1 },
  { pose: "stretch", ms: 2000 },
  { pose: "loaf", ms: 2000 },
  { pose: "knead", ms: 3200, prop: "hearts" },
  { pose: "loaf", ms: 2200 },
  { pose: "sleep", ms: 8000, prop: "snores" },
  { pose: "yawn", ms: 1600 },
  { pose: "sit", ms: 1500 },
];

/** Where the routine picks up after the cursor leaves: sitting, then on with the first step. */
export const FLOOR_RESUME_STEP = FLOOR_ROUTINE.length - 1;

/** Before the first step: sitting at the left end. */
export const FLOOR_START: FloorFrame = { pose: "sit", x: 0, moveMs: 0, facing: 1, prop: null, arc: 0, toy: null };

export const moveTime = (from: number, to: number, speed: number) => Math.round((Math.abs(to - from) / speed) * 1000);
export const towards = (from: number, to: number, facing: Facing): Facing => (to > from ? 1 : to < from ? -1 : facing);

/** How high a pounce of `distance` px goes. */
export function arcFor(distance: number) {
  return Math.min(MAX_ARC, Math.max(MIN_ARC, Math.round(distance * ARC_SHARE)));
}

export function toyFrame(step: ToyStep | undefined, travel: number, previous: ToyFrame | null): ToyFrame | null {
  if (!step) return null;
  const x = step.at * travel + TOY_OFFSET;
  const continues = previous !== null && previous.kind === step.kind && !step.appear;
  const from = continues ? previous.x : x;
  return {
    kind: step.kind,
    x,
    moveMs: moveTime(from, x, step.speed ?? TOY_SPEED[step.kind]),
    // A mouse comes out of its hole facing the cat; a toy at rest keeps the way it faced.
    facing: continues ? towards(from, x, previous.facing) : -1,
    leaving: step.leaving === true,
  };
}

/**
 * The frame for `step` from where the cat is now (`x`, in floor px; `travel` is the room it has) and
 * the toy the last step left, and how long the step lasts: the cat's move or rest, or the toy's
 * move or exit if that takes longer.
 */
export function stepFrame(step: FloorStep, x: number, facing: Facing, travel: number, previousToy: ToyFrame | null): { frame: FloorFrame; holdMs: number } {
  const target = step.to === undefined ? x : step.to * travel;
  const moveMs = moveTime(x, target, step.speed ?? FLOOR_WALK_SPEED);
  const toy = toyFrame(step.toy, travel, previousToy);
  return {
    frame: {
      pose: step.pose,
      x: target,
      moveMs,
      facing: step.to === undefined ? step.face ?? facing : towards(x, target, facing),
      prop: step.prop ?? null,
      arc: step.pose === "leap" ? arcFor(Math.abs(target - x)) : 0,
      toy,
    },
    holdMs: Math.max(step.to === undefined ? step.ms ?? 1000 : moveMs, toy?.moveMs ?? 0, toy?.leaving ? TOY_LEAVE_MS : 0),
  };
}

/** The frame for step `index` of the cat's own routine, and how long it lasts. */
export function floorFrame(index: number, x: number, facing: Facing, travel: number, previousToy: ToyFrame | null): { frame: FloorFrame; holdMs: number } {
  return stepFrame(FLOOR_ROUTINE[index % FLOOR_ROUTINE.length], x, facing, travel, previousToy);
}

/** A toy the cursor interrupted: it stays where it got to and fades. */
export function settleToy(toy: ToyFrame, x: number): ToyFrame {
  return { ...toy, x, moveMs: 0, leaving: true };
}

/**
 * How the cat answers a cursor at `cursorX` (floor px) near the floor: the bar's rules (it runs to
 * a far cursor, walks to a near one, swats at it, and purrs when it rests there), over `travel`.
 */
export function floorCursorFrame(cursorX: number, x: number, facing: Facing, stillMs: number, travel: number, toy: ToyFrame | null): FloorFrame {
  return { ...cursorFrame(cursorX, x, facing, stillMs, 0, travel), arc: 0, toy };
}
