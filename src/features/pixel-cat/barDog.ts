// What the dog does on the collapsed bar's short lane: a day of its own, and how it answers the
// cursor over the bar. Pure functions, like brain.ts, which has the cat's; the timers are in
// useCatBrain.ts. The floor's dog (dogBrain.ts) has toys and a house; the bar's has neither.
import { cursorFrame, RUN_SPEED, TRAVEL, type CatFrame, type Facing } from "./brain.ts";
import type { DogPose } from "./dogSprite.ts";
import type { DogStep } from "./dogBrain.ts";
import { moveTime, towards } from "./floorBrain.ts";
import { DOG_ANSWER } from "./petCall.ts";

/** px per second on the lane: a little quicker than the bar's cat (brain.ts WALK_SPEED). */
const BAR_DOG_WALK_SPEED = 18;
const BAR_DOG_SNIFF_SPEED = 10;
const BAR_DOG_ZOOM_SPEED = 120;

/** One round of the dog's day on the bar, then it starts over. */
export const BAR_DOG_ROUTINE: readonly DogStep[] = [
  { pose: "walk", to: 1 },
  { pose: "sit", ms: 2200, face: 1 },
  { pose: "happy", ms: 1500, prop: "hearts" },
  // Sniffs its way back along the lane, picks something up, and tells the world about it.
  { pose: "sniff", to: 0.55, speed: BAR_DOG_SNIFF_SPEED },
  { pose: "alert", ms: 900, face: -1, prop: "notice" },
  { pose: "sniff", to: 0.3, speed: BAR_DOG_SNIFF_SPEED },
  { pose: "bark", ms: 1400, face: -1, prop: "bark" },
  { pose: "sit", ms: 1000, face: 1 },
  // A roll on its back for a belly rub nobody is giving.
  { pose: "walk", to: 0.6 },
  { pose: "roll", ms: 3000, prop: "hearts" },
  { pose: "sit", ms: 1200, face: 1 },
  { pose: "happy", ms: 1400, prop: "hearts" },
  // An itch: scratches behind its ear, cocks its head, and shakes itself off.
  { pose: "walk", to: 0.4 },
  { pose: "scratch", ms: 2200, face: 1 },
  { pose: "tilt", ms: 2200, face: -1, prop: "question" },
  { pose: "shake", ms: 1400, face: 1 },
  { pose: "sit", ms: 1000, face: 1 },
  // Sits up and begs, then gives up.
  { pose: "walk", to: 0.7 },
  { pose: "beg", ms: 3200, face: 1, prop: "hearts" },
  { pose: "happy", ms: 1300, prop: "hearts" },
  // Balances a ball, offers a paw, then sneezes.
  { pose: "balance", ms: 4200, face: 1, prop: "ball" },
  { pose: "happy", ms: 1200, prop: "hearts" },
  { pose: "wave", ms: 1900, face: 1 },
  { pose: "sneeze", ms: 1600, face: 1 },
  { pose: "shake", ms: 900, face: 1 },
  // A long nap at the start of the lane.
  { pose: "walk", to: 0 },
  { pose: "yawn", ms: 1600, face: 1 },
  { pose: "down", ms: 2200 },
  { pose: "sleep", ms: 7000, prop: "snores" },
  { pose: "yawn", ms: 1600 },
  { pose: "sit", ms: 1400 },
  // Spots something that is not there, then bolts there and back.
  { pose: "alert", ms: 900, face: -1, prop: "question" },
  { pose: "run", to: 1, speed: BAR_DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.1, speed: BAR_DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "run", to: 0.7, speed: BAR_DOG_ZOOM_SPEED, prop: "dust" },
  { pose: "sit", ms: 1800 },
  { pose: "walk", to: 0 },
  { pose: "sit", ms: 1400, face: 1 },
];

/** Where the routine picks up after the cursor leaves: sitting, then on with the first step. */
export const BAR_DOG_RESUME_STEP = BAR_DOG_ROUTINE.length - 1;

/** The frame for step `index` of the dog's day from where it is now, and how long it lasts. */
export function dogRoutineFrame(index: number, x: number, facing: Facing): { frame: CatFrame<DogPose>; holdMs: number } {
  const step = BAR_DOG_ROUTINE[index % BAR_DOG_ROUTINE.length];
  const target = step.to === undefined ? x : step.to * TRAVEL;
  const moveMs = moveTime(x, target, step.speed ?? BAR_DOG_WALK_SPEED);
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

/** A dog that followed the cursor out of its lane runs back to the start of it. */
export function dogHomeFrame(x: number): CatFrame<DogPose> | null {
  return x < 0 ? { pose: "run", x: 0, moveMs: moveTime(x, 0, RUN_SPEED), facing: 1, prop: null } : null;
}

/**
 * How the dog answers the cursor at `cursorX` (lane px), by the cat's rules (brain.ts cursorFrame)
 * in its own poses: it runs over, walks, barks at a cursor on it, pants under a resting one and
 * rolls over when it is petted long enough.
 */
export function dogCursorFrame(cursorX: number, x: number, facing: Facing, stillMs: number, minX = 0): CatFrame<DogPose> {
  const answer = cursorFrame(cursorX, x, facing, stillMs, minX);
  return { ...answer, pose: DOG_ANSWER[answer.pose] ?? "alert", prop: answer.pose === "bat" ? "bark" : answer.prop };
}
