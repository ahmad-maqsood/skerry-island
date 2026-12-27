// The acts the open island's two pets go through, one after the other (petDirector.ts plays them):
// each pet's own day while the other is in its house, and the scenes they share: a game of tag, a ball
// that starts a squabble, a nap side by side, the great cat and dog war, and the truce after it. Pure
// data; positions are shares of the floor, so a scene works at any width.
import type { CatProp } from "./brain.ts";
import { DOG_ROUTINE, type DogStep } from "./dogBrain.ts";
import { FLOOR_ROUTINE, type FloorStep } from "./floorBrain.ts";
import type { Beat, HomeMood } from "./petTypes.ts";

export type ActId = "play" | "catSolo" | "fetch" | "dogSolo" | "war" | "truce" | "nap" | "catAlone" | "dogAlone";

/** Where each pet has to be for an act to start: out on the floor, or in its house. */
export type Need = { cat: "out" | "home"; dog: "out" | "home" };

/** The chapter of each pet's own day to play next. */
export type Chapters = { cat: number; dog: number };

/** The order of the acts with both pets about. Each pet's own day gets two chapters at a time. */
export const ACT_CYCLE: readonly ActId[] = ["play", "catSolo", "dogSolo", "fetch", "war", "truce", "catSolo", "nap", "dogSolo"];

/** Speed of a pet going home, and how long it takes to slip in or step out of the door. */
export const HOME_SPEED = 110;
export const DOOR_MS = 520;
/** How many chapters of a pet's own day one act plays. */
const CHAPTERS_PER_ACT = 2;

const chapterStarts = (steps: readonly { chapter?: boolean }[]) => steps.flatMap((step, index) => (step.chapter ? [index] : []));
const CAT_CHAPTERS = chapterStarts(FLOOR_ROUTINE);
const DOG_CHAPTERS = chapterStarts(DOG_ROUTINE);

/** `count` chapters of `steps` from chapter `from`, wrapping round to the first. */
export function chapterSteps<T extends { chapter?: boolean }>(steps: readonly T[], starts: readonly number[], from: number, count: number): T[] {
  const out: T[] = [];
  for (let n = 0; n < count; n++) {
    const chapter = (from + n) % starts.length;
    out.push(...steps.slice(starts[chapter], chapter + 1 < starts.length ? starts[chapter + 1] : steps.length));
  }
  return out;
}

/** How whoever is in a house takes what the other does outside: it wakes for a dash or a bark, peeks at a toy. */
function reaction(pose: string, prop: CatProp | undefined, toy: boolean): HomeMood {
  if (prop === "bark" || prop === "notice" || prop === "dust" || ["run", "leap", "bark", "growl", "arch", "howl"].includes(pose)) return "alert";
  return toy || ["sniff", "dig", "bow", "roll", "stalk", "crouch"].includes(pose) ? "peek" : "sleep";
}

const catBeat = ({ pose, to, speed, ms, face, prop, toy }: FloorStep): Beat => ({
  cat: { pose, to, speed, ms, face, prop },
  toy,
  homeMood: { dog: reaction(pose, prop, toy !== undefined) },
});
const dogBeat = ({ pose, to, speed, ms, face, prop, toy }: DogStep): Beat => ({
  dog: { pose, to, speed, ms, face, prop },
  toy,
  homeMood: { cat: reaction(pose, prop, toy !== undefined) },
});

/** The cat's own day while the dog is in its house, from `chapters.cat` on. */
export const catSoloBeats = (chapters: Chapters, count = CHAPTERS_PER_ACT) =>
  chapterSteps(FLOOR_ROUTINE, CAT_CHAPTERS, chapters.cat, count).map(catBeat);
/** The dog's own day while the cat is in its house, from `chapters.dog` on. */
export const dogSoloBeats = (chapters: Chapters, count = CHAPTERS_PER_ACT) =>
  chapterSteps(DOG_ROUTINE, DOG_CHAPTERS, chapters.dog, count).map(dogBeat);

export const CAT_CHAPTER_COUNT = CAT_CHAPTERS.length;
export const DOG_CHAPTER_COUNT = DOG_CHAPTERS.length;

/** A game of tag: a play bow, the dog bolts and the cat chases, then the other way round. */
const PLAY: readonly Beat[] = [
  { cat: { pose: "walk", to: 0.3, speed: 60 }, dog: { pose: "walk", to: 0.7, speed: 60 } },
  { cat: { pose: "alert", ms: 900, face: 1, prop: "notice" }, dog: { pose: "alert", ms: 900, face: -1, prop: "notice" } },
  { cat: { pose: "crouch", ms: 1300, face: 1 }, dog: { pose: "bow", ms: 1500, face: -1 } },
  { cat: { pose: "run", to: 0.78, speed: 170 }, dog: { pose: "run", to: 0.95, speed: 190, prop: "dust" } },
  { cat: { pose: "bat", ms: 900, face: 1 }, dog: { pose: "alert", ms: 900, face: -1, prop: "notice" } },
  { cat: { pose: "run", to: 0.12, speed: 180, prop: "dust" }, dog: { pose: "run", to: 0.32, speed: 170 } },
  { cat: { pose: "sit", ms: 1000, face: 1 }, dog: { pose: "happy", ms: 1800, face: -1, prop: "hearts" } },
  { cat: { pose: "crouch", ms: 1200, face: 1 }, dog: { pose: "sniff", ms: 1200, face: -1 } },
  { cat: { pose: "leap", to: 0.52, speed: 210 }, dog: { pose: "alert", ms: 700, face: 1, prop: "notice" } },
  { cat: { pose: "happy", ms: 1700, face: -1, prop: "hearts" }, dog: { pose: "bark", ms: 1500, face: 1, prop: "bark" } },
  // Good game: a wave from each.
  { cat: { pose: "wave", ms: 2100, face: -1, prop: "hearts" }, dog: { pose: "wave", ms: 2100, face: 1, prop: "hearts" } },
];

/** The dog's ball rolls up to the cat, which takes it, and the dog has things to say about that. */
const FETCH: readonly Beat[] = [
  { cat: { pose: "walk", to: 0.8, speed: 50 }, dog: { pose: "walk", to: 0.2, speed: 60 } },
  { cat: { pose: "sit", ms: 900, face: -1 }, dog: { pose: "alert", ms: 900, face: 1, prop: "notice" }, toy: { kind: "ball", at: 0.45, appear: true } },
  { cat: { pose: "lookup", ms: 1300, face: -1, prop: "question" }, dog: { pose: "bow", ms: 1300, face: 1 }, toy: { kind: "ball", at: 0.45 } },
  { cat: { pose: "sit", ms: 600, face: -1 }, dog: { pose: "leap", to: 0.42, speed: 200 }, toy: { kind: "ball", at: 0.62, speed: 160 } },
  { cat: { pose: "stalk", to: 0.72, speed: 20 }, dog: { pose: "run", to: 0.55, speed: 130 }, toy: { kind: "ball", at: 0.62 } },
  { cat: { pose: "crouch", ms: 1100, face: -1 }, dog: { pose: "alert", ms: 1100, face: 1, prop: "notice" }, toy: { kind: "ball", at: 0.62 } },
  { cat: { pose: "leap", to: 0.66, speed: 210 }, dog: { pose: "bark", ms: 1000, face: 1, prop: "bark" }, toy: { kind: "ball", at: 0.2, speed: 220 } },
  { cat: { pose: "happy", ms: 1500, face: -1, prop: "hearts" }, dog: { pose: "run", to: 0.22, speed: 150 }, toy: { kind: "ball", at: 0.2 } },
  { cat: { pose: "sit", ms: 1400, face: -1 }, dog: { pose: "happy", ms: 1400, face: 1, prop: "hearts" }, toy: { kind: "ball", at: 0.2, leaving: true } },
];

/** The great cat and dog war: a stare-down, insults, a charge, a cloud of dust, and both home in a huff. */
const WAR: readonly Beat[] = [
  { cat: { pose: "run", to: 0.12, speed: 90 }, dog: { pose: "run", to: 0.88, speed: 90 } },
  { cat: { pose: "sit", ms: 1200, face: 1 }, dog: { pose: "sit", ms: 1200, face: -1 } },
  { cat: { pose: "alert", ms: 1500, face: 1, prop: "notice" }, dog: { pose: "alert", ms: 1500, face: -1, prop: "notice" } },
  { cat: { pose: "arch", ms: 1600, face: 1, prop: "notice" }, dog: { pose: "bark", ms: 1600, face: -1, prop: "bark" } },
  { cat: { pose: "arch", ms: 1400, face: 1 }, dog: { pose: "growl", ms: 1400, face: -1 } },
  { cat: { pose: "stalk", to: 0.3, speed: 22 }, dog: { pose: "walk", to: 0.7, speed: 34 } },
  { cat: { pose: "crouch", ms: 1400, face: 1 }, dog: { pose: "growl", ms: 1400, face: -1 } },
  { cat: { pose: "leap", to: 0.44, speed: 210 }, dog: { pose: "run", to: 0.56, speed: 190, prop: "dust" } },
  { cat: { pose: "sit", presence: "hidden", ms: 3400 }, dog: { pose: "sit", presence: "hidden", ms: 3400 }, fx: { kind: "brawl", at: 0.5 } },
  { cat: { pose: "leap", to: 0.2, speed: 200 }, dog: { pose: "run", to: 0.8, speed: 160, prop: "dust" } },
  { cat: { pose: "arch", ms: 1400, face: 1, prop: "notice" }, dog: { pose: "growl", ms: 1400, face: -1 } },
  { cat: { pose: "run", to: "home", speed: 120 }, dog: { pose: "run", to: "home", speed: 120 } },
  { cat: { pose: "sit", presence: "home", mood: "alert", ms: DOOR_MS }, dog: { pose: "sit", presence: "home", mood: "alert", ms: DOOR_MS } },
  { homeMood: { cat: "peek", dog: "peek" }, ms: 2200 },
];

/** Back out after the war: shy, back to back, then curious, and the dog digs up a bone to share. */
const TRUCE: readonly Beat[] = [
  { cat: { pose: "walk", to: 0.25, speed: 30 }, dog: { pose: "walk", to: 0.75, speed: 30 } },
  { cat: { pose: "sit", ms: 1500, face: -1 }, dog: { pose: "sit", ms: 1500, face: 1 } },
  { cat: { pose: "alert", ms: 1000, face: 1, prop: "question" }, dog: { pose: "alert", ms: 1000, face: -1, prop: "question" } },
  { cat: { pose: "walk", to: 0.42, speed: 28 }, dog: { pose: "walk", to: 0.58, speed: 28 } },
  { cat: { pose: "sit", ms: 2200, face: 1 }, dog: { pose: "dig", ms: 2200, face: -1, prop: "dirt" }, toy: { kind: "bone", at: 0.46, appear: true } },
  { cat: { pose: "happy", ms: 1600, face: 1, prop: "hearts" }, dog: { pose: "happy", ms: 1600, face: -1, prop: "hearts" }, toy: { kind: "bone", at: 0.46 } },
  { cat: { pose: "sit", ms: 1600, face: 1, prop: "hearts" }, dog: { pose: "sit", ms: 1600, face: -1, prop: "hearts" }, toy: { kind: "bone", at: 0.46, leaving: true } },
];

/** A nap side by side, the cat facing the dog. */
const NAP: readonly Beat[] = [
  { cat: { pose: "walk", to: 0.42, speed: 40 }, dog: { pose: "walk", to: 0.56, speed: 40 } },
  { cat: { pose: "sit", ms: 1500, face: 1 }, dog: { pose: "sit", ms: 1500, face: -1 } },
  { cat: { pose: "yawn", ms: 1600, face: 1 }, dog: { pose: "yawn", ms: 1600, face: -1 } },
  { cat: { pose: "loaf", ms: 2000 }, dog: { pose: "down", ms: 2000 } },
  { cat: { pose: "sleep", ms: 8000, prop: "snores" }, dog: { pose: "sleep", ms: 8000, prop: "snores" } },
  { cat: { pose: "yawn", ms: 1600 }, dog: { pose: "yawn", ms: 1600 } },
  { cat: { pose: "stretch", ms: 2000 }, dog: { pose: "bow", ms: 2000 } },
];

/** What an act needs of the pets before it starts, and the beats it plays. */
export type Act = { need: Need; beats: (chapters: Chapters, withDog: boolean) => readonly Beat[] };

const together = (beats: readonly Beat[]): Act => ({ need: { cat: "out", dog: "out" }, beats: () => beats });

export const ACTS: Record<ActId, Act> = {
  play: together(PLAY),
  fetch: together(FETCH),
  war: together(WAR),
  truce: together(TRUCE),
  nap: together(NAP),
  catSolo: { need: { cat: "out", dog: "home" }, beats: (chapters) => catSoloBeats(chapters) },
  dogSolo: { need: { cat: "home", dog: "out" }, beats: (chapters) => dogSoloBeats(chapters) },
  // Without a dog the cat has the floor to itself, and plays through its whole day.
  catAlone: { need: { cat: "out", dog: "home" }, beats: () => catSoloBeats({ cat: 0, dog: 0 }, CAT_CHAPTER_COUNT) },
  // The same for the dog without a cat.
  dogAlone: { need: { cat: "home", dog: "out" }, beats: () => dogSoloBeats({ cat: 0, dog: 0 }, DOG_CHAPTER_COUNT) },
};

/** The chapters left after `id` has played, so the next solo act carries on where this one stopped. */
export function chaptersAfter(id: ActId, chapters: Chapters): Chapters {
  if (id === "catSolo") return { ...chapters, cat: (chapters.cat + CHAPTERS_PER_ACT) % CAT_CHAPTER_COUNT };
  if (id === "dogSolo") return { ...chapters, dog: (chapters.dog + CHAPTERS_PER_ACT) % DOG_CHAPTER_COUNT };
  return chapters;
}
