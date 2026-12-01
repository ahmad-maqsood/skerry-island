// The shapes the open island's two pets share: where each one is and what it shows, and the
// beats the director (petDirector.ts) plays them through.
import type { CatFrame, CatProp, Facing } from "./brain.ts";
import type { DogPose } from "./dogSprite.ts";
import type { ToyFrame, ToyStep } from "./floorBrain.ts";
import type { CatPose } from "./sprite.ts";

export type Pet = "cat" | "dog";

/** On the floor, inside its house, or lost in the dust cloud of a fight. */
export type Presence = "out" | "home" | "hidden";

/** What a house shows of whoever is inside: asleep, eyes peeking out, or wide awake and watching. */
export type HomeMood = "sleep" | "peek" | "alert";

export type PetFrame<P extends string> = CatFrame<P> & {
  /** How high a pounce goes in px, while the pose is a leap. */
  arc: number;
  presence: Presence;
  /** Only while `presence` is "home". */
  mood: HomeMood;
};
export type CatPetFrame = PetFrame<CatPose>;
export type DogPetFrame = PetFrame<DogPose>;

/** The dust cloud of a fight, centred at `x` in floor px. */
export type FxFrame = { kind: "brawl"; x: number };

/** Everything the floor draws for one moment: both pets, the toy between them and the cloud. */
export type PetsFrame = { cat: CatPetFrame; dog: DogPetFrame; toy: ToyFrame | null; fx: FxFrame | null };

/** What one pet does in one beat, as the routines in floorBrain.ts and dogBrain.ts describe it. */
export type ActorStep<P extends string> = {
  pose: P;
  /** A share of the travel, or "home" for the door of its own house. */
  to?: number | "home";
  speed?: number;
  /** How long a step that does not move lasts. */
  ms?: number;
  face?: Facing;
  prop?: CatProp;
  /** Where it is when the step starts; "home" is inside, so the house shows it and the floor does not. */
  presence?: Presence;
  mood?: HomeMood;
};

/**
 * One moment of a scene for both pets at once. A pet without a step stays as it was, which for
 * one asleep in its house is a mood of the house (`homeMood`). The beat lasts as long as the longest
 * move or rest in it, at least `ms`.
 */
export type Beat = {
  cat?: ActorStep<CatPose>;
  dog?: ActorStep<DogPose>;
  toy?: ToyStep;
  fx?: { kind: "brawl"; at: number };
  ms?: number;
  homeMood?: { cat?: HomeMood; dog?: HomeMood };
};

export type Pets = { cat: CatPetFrame; dog: DogPetFrame; toy: ToyFrame | null };
