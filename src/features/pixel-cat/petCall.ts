// How the pets answer the cursor when it comes down to the open island's floor: the cat as on the bar
// (brain.ts cursorFrame), the dog the same way in its own poses, whichever of them was called. Pure.
import { CAT_WIDTH, cursorFrame, type Facing } from "./brain.ts";
import type { DogPose } from "./dogSprite.ts";
import type { PixelCatCall } from "./model.ts";
import type { CatPetFrame, DogPetFrame, Pet, PetFrame, PetsFrame } from "./petTypes.ts";
import type { CatPose } from "./sprite.ts";

export type Callees = { cat: boolean; dog: boolean };

/** Side by side at the cursor when both come, so the dog does not stand on the cat. */
const SIDE_BY_SIDE = CAT_WIDTH * 0.55;

/** The pet a held key picks for this call alone: Shift calls the dog, Ctrl the cat, both keys (or none) the setting. */
export function pickedByKey(shift: boolean, ctrl: boolean): Pet | null {
  if (shift === ctrl) return null;
  return shift ? "dog" : "cat";
}

/** Who answers a call: the setting, or the pet a held key picked; a pet on its own always does. */
export function whoComes(call: PixelCatCall, withDog: boolean, picked: Pet | null, withCat = true): Callees {
  if (!withCat) return { cat: false, dog: true };
  if (!withDog) return { cat: true, dog: false };
  const which: PixelCatCall = picked ?? call;
  return { cat: which !== "dog", dog: which !== "cat" };
}

/** The dog's pose for each pose the cat answers the cursor with; the bar's dog (barDog.ts) answers the same way. */
export const DOG_ANSWER: Partial<Record<CatPose, DogPose>> = { bat: "bark", happy: "happy", knead: "roll", alert: "alert", run: "run", walk: "walk" };

const facingAway = (x: number, cursorX: number): Facing => (cursorX < x + CAT_WIDTH / 2 ? 1 : -1);

/** A pet that was not called: out on the floor it sits with its back to the cursor, in its house it peeks. */
function ignore<P extends string>(frame: PetFrame<P>, x: number, sit: P, cursorX: number): PetFrame<P> {
  if (frame.presence === "home") return { ...frame, moveMs: 0, mood: "peek" };
  return { ...frame, pose: sit, x, moveMs: 0, arc: 0, prop: null, facing: facingAway(x, cursorX), presence: "out" };
}

function catAnswer(frame: CatPetFrame, x: number, cursorX: number, stillMs: number, travel: number): CatPetFrame {
  return { ...cursorFrame(cursorX, x, frame.facing, stillMs, 0, travel), arc: 0, presence: "out", mood: frame.mood };
}

function dogAnswer(frame: DogPetFrame, x: number, cursorX: number, stillMs: number, travel: number): DogPetFrame {
  const answer = cursorFrame(cursorX, x, frame.facing, stillMs, 0, travel);
  return {
    ...answer,
    pose: DOG_ANSWER[answer.pose] ?? "alert",
    prop: answer.pose === "bat" ? "bark" : answer.prop,
    arc: 0,
    presence: "out",
    mood: frame.mood,
  };
}

/** The first moment of a call: the called pets sit up with a "!", the others turn away. `x` is where each is now. */
export function noticeFrame(now: PetsFrame, x: Record<Pet, number>, cursorX: number, who: Callees): PetsFrame {
  const look = (at: number): Facing => (cursorX < at + CAT_WIDTH / 2 ? -1 : 1);
  const cat: CatPetFrame = who.cat
    ? { ...now.cat, pose: "alert", x: x.cat, moveMs: 0, arc: 0, prop: "notice", facing: look(x.cat), presence: "out" }
    : ignore(now.cat, x.cat, "sit", cursorX);
  const dog: DogPetFrame = who.dog
    ? { ...now.dog, pose: "alert", x: x.dog, moveMs: 0, arc: 0, prop: "notice", facing: look(x.dog), presence: "out" }
    : ignore(now.dog, x.dog, "sit", cursorX);
  return { ...now, cat, dog, fx: null };
}

/** The same pose and way of moving as before: restarting it would only make the pet stutter. */
function unchanged(next: PetFrame<string>, now: PetFrame<string>) {
  const sameMove = next.moveMs > 0 && Math.abs(next.x - now.x) < 1;
  const sameStay = next.moveMs === 0 && now.moveMs === 0;
  if (next.pose === now.pose && next.facing === now.facing && next.prop === now.prop && next.presence === now.presence && next.mood === now.mood && (sameMove || sameStay)) return true;
  // A run closing in keeps running to its target rather than dropping to a walk at the end.
  return sameMove && now.pose === "run" && next.pose === "walk";
}

/**
 * How the pets answer a cursor at `cursorX` (floor px) from where they are (`x`): the called ones run
 * over, walk, swat or bark, purr or pant under it and, petted long enough, knead or roll over; the others
 * keep out of it. Null when nothing needs to change.
 */
export function answerFrame(now: PetsFrame, x: Record<Pet, number>, cursorX: number, stillMs: number, who: Callees, travel: number): PetsFrame | null {
  const both = who.cat && who.dog;
  const cat = who.cat ? catAnswer(now.cat, x.cat, both ? cursorX + SIDE_BY_SIDE : cursorX, stillMs, travel) : ignore(now.cat, x.cat, "sit", cursorX);
  const dog = who.dog ? dogAnswer(now.dog, x.dog, both ? cursorX - SIDE_BY_SIDE : cursorX, stillMs, travel) : ignore(now.dog, x.dog, "sit", cursorX);
  if (unchanged(cat, now.cat) && unchanged(dog, now.dog)) return null;
  return { ...now, cat, dog };
}
