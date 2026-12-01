// Runs the open island's two pets through their acts (petScenes.ts), one beat at a time. Pure
// functions; the timers are in useFloorPets.ts. Between acts a pet that has to be in its house
// runs home and slips in, and one that has to be out steps out of the door first.
import { CAT_WIDTH } from "./brain.ts";
import type { DogPose } from "./dogSprite.ts";
import { DOG_WALK_SPEED } from "./dogBrain.ts";
import { arcFor, FLOOR_WALK_SPEED, moveTime, toyFrame, TOY_LEAVE_MS, towards } from "./floorBrain.ts";
import { homeX } from "./houses.ts";
import { ACT_CYCLE, ACTS, chaptersAfter, DOOR_MS, HOME_SPEED, type ActId, type Chapters, type Need } from "./petScenes.ts";
import type { ActorStep, Beat, CatPetFrame, DogPetFrame, Pet, PetFrame, Pets, PetsFrame } from "./petTypes.ts";
import type { CatPose } from "./sprite.ts";

/** A beat never lasts less than this, so a scene of empty beats cannot spin. */
const MIN_HOLD_MS = 200;

export type Director = {
  pets: Pets;
  /** The beats still to play in the act under way. */
  queue: readonly Beat[];
  /** Index into the act cycle of the act to start next. */
  next: number;
  chapters: Chapters;
  withDog: boolean;
  withCat: boolean;
};

const at = <P extends string>(pose: P, presence: PetFrame<P>["presence"]): PetFrame<P> => ({
  pose, x: 0, moveMs: 0, facing: 1, prop: null, arc: 0, presence, mood: "sleep",
});

/**
 * With a dog the pets start in their houses and come out to play; without one the cat is out.
 * Without a cat (`withCat` off) its frame stays indoors for good, and the floor does not draw it.
 */
export function startPets(withDog: boolean, withCat = true): Pets {
  return { cat: at<CatPose>("sit", withDog || !withCat ? "home" : "out"), dog: at<DogPose>("sit", "home"), toy: null };
}

export function startFrame(pets: Pets): PetsFrame {
  return { ...pets, fx: null };
}

/**
 * Held still (reduced motion): the cat sits out on the floor, the dog, if there is one, in its
 * house. With no cat the dog is the one sitting out.
 */
export function stillFrame(withDog: boolean, withCat = true): PetsFrame {
  const pets = startPets(withDog, withCat);
  return startFrame(withCat
    ? { ...pets, cat: { ...pets.cat, presence: "out" } }
    : { ...pets, dog: { ...pets.dog, presence: "out" } });
}

export function newDirector(withDog: boolean, withCat = true): Director {
  return { pets: startPets(withDog, withCat), queue: [], next: 0, chapters: { cat: 0, dog: 0 }, withDog, withCat };
}

/** The acts to go round: the shared cycle for two pets, one long day for a pet on its own. */
function actCycle({ withDog, withCat }: Director): readonly ActId[] {
  if (!withCat) return ["dogAlone"];
  return withDog ? ACT_CYCLE : ["catAlone"];
}

/** One pet's step: where it goes from `prev`, how it shows and how long that takes. */
function stepActor<P extends string>(step: ActorStep<P>, prev: PetFrame<P>, pet: Pet, travel: number, walkSpeed: number): { frame: PetFrame<P>; holdMs: number } {
  const x = prev.x;
  const target = step.to === undefined ? x : step.to === "home" ? homeX(pet, travel) : step.to * travel;
  const moveMs = moveTime(x, target, step.speed ?? walkSpeed);
  return {
    frame: {
      pose: step.pose,
      x: target,
      moveMs,
      facing: step.to === undefined ? step.face ?? prev.facing : towards(x, target, prev.facing),
      prop: step.prop ?? null,
      arc: step.pose === "leap" ? arcFor(Math.abs(target - x)) : 0,
      presence: step.presence ?? "out",
      mood: step.mood ?? "sleep",
    },
    holdMs: step.to === undefined ? step.ms ?? 1000 : moveMs,
  };
}

/** A pet with no step in a beat stays as it was; in its house it follows the house's mood. */
function stay<P extends string>(prev: PetFrame<P>, pet: Pet, travel: number, mood: PetFrame<P>["mood"] | undefined): PetFrame<P> {
  const home = prev.presence === "home";
  return { ...prev, x: home ? homeX(pet, travel) : prev.x, moveMs: 0, arc: 0, mood: home ? mood ?? "sleep" : prev.mood };
}

/** The frames for `beat` from `pets` (at rest where the last beat left them), and how long it lasts. */
export function applyBeat(pets: Pets, beat: Beat, travel: number): { pets: Pets; frame: PetsFrame; holdMs: number } {
  let holdMs = beat.ms ?? 0;
  let cat: CatPetFrame = stay(pets.cat, "cat", travel, beat.homeMood?.cat);
  let dog: DogPetFrame = stay(pets.dog, "dog", travel, beat.homeMood?.dog);
  if (beat.cat) {
    const step = stepActor(beat.cat, cat, "cat", travel, FLOOR_WALK_SPEED);
    cat = step.frame;
    holdMs = Math.max(holdMs, step.holdMs);
  }
  if (beat.dog) {
    const step = stepActor(beat.dog, dog, "dog", travel, DOG_WALK_SPEED);
    dog = step.frame;
    holdMs = Math.max(holdMs, step.holdMs);
  }
  const toy = toyFrame(beat.toy, travel, pets.toy);
  if (toy) holdMs = Math.max(holdMs, toy.moveMs, toy.leaving ? TOY_LEAVE_MS : 0);
  const fx = beat.fx ? { kind: beat.fx.kind, x: beat.fx.at * travel + CAT_WIDTH / 2 } : null;
  const next: Pets = { cat, dog, toy };
  return { pets: next, frame: { ...next, fx }, holdMs: Math.max(holdMs, MIN_HOLD_MS) };
}

/** The beats that get each pet where `need` wants it: home in a run and inside, or out of the door. */
export function prelude(pets: Pets, need: Need): Beat[] {
  const goHome: Beat = {};
  const slipIn: Beat = {};
  const exit: Beat = {};
  if (need.cat === "home" && pets.cat.presence !== "home") {
    goHome.cat = { pose: "run", to: "home", speed: HOME_SPEED };
    slipIn.cat = { pose: "sit", presence: "home", ms: DOOR_MS };
  }
  if (need.dog === "home" && pets.dog.presence !== "home") {
    goHome.dog = { pose: "run", to: "home", speed: HOME_SPEED };
    slipIn.dog = { pose: "sit", presence: "home", ms: DOOR_MS };
  }
  if (need.cat === "out" && pets.cat.presence === "home") exit.cat = { pose: "sit", ms: DOOR_MS };
  if (need.dog === "out" && pets.dog.presence === "home") exit.dog = { pose: "sit", ms: DOOR_MS };
  const beats: Beat[] = [];
  if (goHome.cat || goHome.dog) beats.push(goHome, slipIn);
  if (exit.cat || exit.dog) beats.push(exit);
  return beats;
}

/** The act to start next: its id, and the beats to get there and play it. */
export function planAct(director: Director): { id: ActId; beats: Beat[] } {
  const cycle = actCycle(director);
  const id = cycle[director.next % cycle.length];
  const act = ACTS[id];
  return { id, beats: [...prelude(director.pets, act.need), ...act.beats(director.chapters, director.withDog)] };
}

/** The next beat, starting a new act when the last one is done. */
export function advance(director: Director, travel: number): { director: Director; frame: PetsFrame; holdMs: number } {
  let { queue, next, chapters } = director;
  if (queue.length === 0) {
    const plan = planAct(director);
    queue = plan.beats;
    next = (director.next + 1) % actCycle(director).length;
    chapters = chaptersAfter(plan.id, director.chapters);
  }
  const [beat, ...rest] = queue;
  const played = applyBeat(director.pets, beat, travel);
  return { director: { ...director, pets: played.pets, queue: rest, next, chapters }, frame: played.frame, holdMs: played.holdMs };
}
