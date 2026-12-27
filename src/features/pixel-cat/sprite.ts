import { CAT_TRICKS } from "./catTricks.ts";

/**
 * The cat as pixel grids, facing right: `k` is fur, `e` an eye, `p` pink (nose, mouth, tongue),
 * `.` nothing. Every picture is SPRITE_WIDTH by SPRITE_HEIGHT. A pose is one picture, two
 * that swap in turn, or four played round (the gallop).
 */
export const SPRITE_WIDTH = 16;
export const SPRITE_HEIGHT = 9;

const BODY = [
  "..........k....k",
  ".k........kp..pk",
  ".k........kkkkkk",
  ".k........kekkkp",
  ".kkkkkkkkkkkkkk.",
  "..kkkkkkkkkkkkk.",
  "...kkkkkkkkkkk..",
] as const;
const WALK_STRIDE = [...BODY, "..k.k.......k.k.", "..k.k.......k.k."] as const;
const WALK_TOGETHER = [...BODY, "...kk........kk.", "...k.........k.."] as const;
/** Stretched out in the air: the gallop's long frame, and the pounce. */
const LEAP = [
  "..........k....k",
  "..........kp..pk",
  "k.........kkkkkk",
  "kk........kekkkp",
  ".kkkkkkkkkkkkkk.",
  "...kkkkkkkkkkk..",
  "..kkk.......kkk.",
  ".kk..........kk.",
  "................",
] as const;

/*
 * The gallop, four frames: stretched out, landing on the front paws, legs gathered under the body,
 * then pushing off the hind paws.
 */
const gallop = (legs: readonly string[]) => [
  "..........k....k",
  "..........kp..pk",
  "k.........kkkkkk",
  "kk........kekkkp",
  ".kkkkkkkkkkkkkk.",
  ...legs,
];
const GALLOP_REACH = gallop(["..kkkkkkkkkkkkk.", ".kkkkkkkkkkkkk..", ".kk..........kk.", "kk............kk"]);
const GALLOP_LAND = gallop(["..kkkkkkkkkkkkk.", "..kkkkkkkkkkkk..", "kkk.........k.k.", "............k.k."]);
const GALLOP_GATHER = gallop(["..kkkkkkkkkkkkk.", "..kkkkkkkkkkkk..", "....kk....kk....", ".....kk..kk....."]);
const GALLOP_PUSH = gallop(["..kkkkkkkkkkkkk.", "..kkkkkkkkkkkk..", "..kk.........kk.", "..k............."]);

const EARS = ["..........k....k", "..........kp..pk", "..........kkkkkk"] as const;
const OPEN_EYE = "..........kekkkp";
/** Eyes shut to a line: content, yawning or washing. */
const SHUT_EYE = "..........keekkp";
const SIT_BACK = [".........kkkkkk.", ".......kkkkkkk.."] as const;
const SIT_TAIL_DOWN = ["......kkkkkkkk..", ".....kkkkkkk.k..", ".kkkkkkkkkkk.kk."] as const;
const SIT_TAIL_UP = [".k....kkkkkkkk..", ".k...kkkkkkk.k..", "..kkkkkkkkkk.kk."] as const;
const sit = (eye: string, tail: readonly string[]) => [...EARS, eye, ...SIT_BACK, ...tail];

/** A front paw up at the mouth, the tongue on it, then lowered a little. */
const GROOM_LICK = [
  "................",
  ...EARS,
  ".......kkkkeekkk",
  "......kkkkkkkkp.",
  ".....kkkkkkk.kpk",
  ".....kkkkkk.kk..",
  ".kkkkkkkkkkkk...",
] as const;
const GROOM_LIFT = [
  ...EARS,
  SHUT_EYE,
  ".........kkkkkk.",
  ".......kkkkkkkpk",
  "......kkkkkkk.kk",
  ".....kkkkkkk.kk.",
  ".kkkkkkkkkkkk...",
] as const;

const yawn = (mouth: readonly [string, string]) => [...EARS, SHUT_EYE, ...mouth, ...SIT_TAIL_DOWN];
const YAWN_SMALL = yawn([".........kkkkkp.", ".......kkkkkkk.."]);
const YAWN_WIDE = yawn([".........kkkkpp.", ".......kkkkkkpp."]);

/** A front paw swiping at something just ahead. */
const BAT_LOW = [
  ...EARS, OPEN_EYE,
  ".........kkkkkk.",
  ".......kkkkkkk..",
  "......kkkkkkkkkk",
  ".....kkkkkkk....",
  ".kkkkkkkkkkk.kk.",
] as const;
const BAT_HIGH = [
  ...EARS, OPEN_EYE,
  ".........kkkkkkk",
  ".......kkkkkkk.k",
  "......kkkkkkkk..",
  ".....kkkkkkk....",
  ".kkkkkkkkkkk.kk.",
] as const;

/** Paws tucked under: the loaf. */
const LOAF = [
  "................",
  "................",
  "..........k....k",
  "..........kp..pk",
  "..........kkkkkk",
  "..........kekkkp",
  "...kkkkkkkkkkkk.",
  "..kkkkkkkkkkkkk.",
  ".kkkkkkkkkkkkk..",
] as const;

/** Head low and back end up, wiggling before a pounce. */
const crouch = (tail: readonly [string, string]) => [
  "................",
  "................",
  tail[0],
  tail[1] + "k....k",
  ".kkkk.....kp..pk",
  "..kkkkkkkkkkkkkk",
  "..kkkkkkkkkekkkp",
  "..kkkkkkkkkkkkk.",
  "..k.k......kk.kk",
];
const CROUCH_LEFT = crouch([".k..............", ".k........"]);
const CROUCH_RIGHT = crouch(["...k............", "..k......."]);

/** Front paws down, back end up. */
const STRETCH = [
  ".k..............",
  ".k..............",
  ".kkkk...........",
  ".kkkkkk...k....k",
  "..kkkkkkk.kp..pk",
  "..kk.kkkkkkkkkkk",
  "..k..kkkkkkekkkp",
  "..k...kkkkkkkkk.",
  "..k........kkkkk",
] as const;
/** Curled up, the eye shut to a line. */
const SLEEP = [
  "................",
  "................",
  "................",
  "..........k...k.",
  "....kkkkkkkk.kk.",
  "..kkkkkkkkkkkkk.",
  ".kkkkkkkkkeekkk.",
  ".kkkkkkkkkkkkkp.",
  "..kkkkkkkkkkkkk.",
] as const;

/** On its back with the paws in the air, wiggling: the open island's floor has room to roll. */
const roll = (legs: string) => [
  "................",
  "................",
  legs + "..k....k",
  legs + "..kp..pk",
  ".kkkkkkkkkkkkkkk",
  ".kkkkkkkkkkekkkp",
  ".kkkkkkkkkkkkkk.",
  "..kkkkkkkkkkkk..",
  "...kkkkkkkkkk...",
];
const ROLL_LEFT = roll(".k.k.k.k");
const ROLL_RIGHT = roll("k.k.k.k.");

/** Sitting with a hind leg up at the ear: it taps the ear, then the tail flicks. An itch. */
const SCRATCH_EARS = ["..........k....k", "..........kp..pk"] as const;
const SCRATCH_UP = [...SCRATCH_EARS, "........k.kkkkkk", "........k.keekkp", ".......kkkkkkkk.", ".......kkkkkkk..", ...SIT_TAIL_DOWN] as const;
const SCRATCH_TAP = [...SCRATCH_EARS, "..........kkkkkk", "........kkkeekkp", ".......kkkkkkkk.", ".......kkkkkkk..", ...SIT_TAIL_UP] as const;

/** The loaf with its eyes shut, the front paws pushing in turn: making biscuits. */
const KNEAD_TOP = ["................", "................", "..........k....k", "..........kp..pk", "..........kkkkkk", SHUT_EYE, "...kkkkkkkkkkkk."] as const;
const KNEAD_PUSH = [...KNEAD_TOP, "..kkkkkkkkkkkkk.", ".kkkkkkkkkkkkk.k"] as const;
const KNEAD_REACH = [...KNEAD_TOP, "..kkkkkkkkkkkkkk", ".kkkkkkkkkkkkk.."] as const;

/** Startled: the back up in a hump, the tail up, all four legs stiff. */
const ARCH = [
  ".k..............",
  ".kk...kkkk......",
  ".kkk.kkkkkk.k..k",
  "..kkkkkkkkkkkkkk",
  "..kkkkkkkkkkekkp",
  "...kkkkkkkkkkk..",
  "..k.k.......k.k.",
  "..k.k.......k.k.",
  "..k.k.......k.k.",
] as const;

/** Belly low, tail flat, creeping up on something: slower and lower than a walk. */
const STALK_TOP = ["................", "................", "................", "..........k....k", "kk........kp..pk", ".kkkkkkkkkkkkkkk", "..kkkkkkkkkekkkp", "...kkkkkkkkkkkk."] as const;
const STALK_STEP = [...STALK_TOP, "..k.k.......k.k."] as const;
const STALK_TOGETHER = [...STALK_TOP, "...kk........kk."] as const;

/** Sitting with the head tipped back and the nose up, watching something above. */
const LOOK_HEAD = ["................", ".........k....k.", ".........kk..kkp", ".........kkekkk.", ".........kkkkkk.", ".......kkkkkkk.."] as const;
const LOOK_TAIL_DOWN = [...LOOK_HEAD, ...SIT_TAIL_DOWN] as const;
const LOOK_TAIL_UP = [...LOOK_HEAD, ...SIT_TAIL_UP] as const;

export type CatPose =
  | "walk" | "run" | "sit" | "alert" | "groom" | "yawn" | "bat" | "happy"
  | "loaf" | "crouch" | "leap" | "stretch" | "sleep" | "roll"
  | "scratch" | "knead" | "arch" | "stalk" | "lookup" | "box" | "wave" | "sneeze";

export type PoseArt = {
  frames: readonly (readonly string[])[];
  /** How long one round of the frames takes. */
  frameMs?: number;
  /** Where the open eye is, if the pose blinks: a blink covers it with fur. */
  blink?: { x: number; y: number };
};

const EYE = { x: 11, y: 3 } as const;

/**
 * The picture for `pose` from one pet's table. The cat and the dog have poses of their own (the cat
 * grooms and kneads, the dog barks and digs), so a frame made for one pet can reach the other's table
 * for a moment, for example while the bar's cat is switched for the dog. That used to throw while
 * drawing and take the whole window with it; the picture falls back to sitting, which both have.
 */
export function poseArt(poses: Readonly<Record<string, PoseArt>>, pose: string): PoseArt {
  return Object.prototype.hasOwnProperty.call(poses, pose) ? poses[pose] : poses.sit;
}

export const POSES: Record<CatPose, PoseArt> = {
  ...CAT_TRICKS,
  walk: { frames: [WALK_STRIDE, WALK_TOGETHER], frameMs: 480, blink: EYE },
  run: { frames: [GALLOP_REACH, GALLOP_LAND, GALLOP_GATHER, GALLOP_PUSH], frameMs: 380 },
  sit: { frames: [sit(OPEN_EYE, SIT_TAIL_DOWN), sit(OPEN_EYE, SIT_TAIL_UP)], frameMs: 900, blink: EYE },
  /** Watching the cursor: sitting up with a quick tail. */
  alert: { frames: [sit(OPEN_EYE, SIT_TAIL_UP), sit(OPEN_EYE, SIT_TAIL_DOWN)], frameMs: 420, blink: EYE },
  groom: { frames: [GROOM_LICK, GROOM_LIFT], frameMs: 560 },
  yawn: { frames: [YAWN_WIDE, YAWN_SMALL], frameMs: 1600 },
  bat: { frames: [BAT_LOW, BAT_HIGH], frameMs: 360, blink: EYE },
  happy: { frames: [sit(SHUT_EYE, SIT_TAIL_DOWN), sit(SHUT_EYE, SIT_TAIL_UP)], frameMs: 640 },
  loaf: { frames: [LOAF], blink: { x: 11, y: 5 } },
  crouch: { frames: [CROUCH_LEFT, CROUCH_RIGHT], frameMs: 260 },
  leap: { frames: [LEAP], blink: EYE },
  stretch: { frames: [STRETCH] },
  sleep: { frames: [SLEEP] },
  roll: { frames: [ROLL_LEFT, ROLL_RIGHT], frameMs: 420 },
  scratch: { frames: [SCRATCH_UP, SCRATCH_TAP], frameMs: 300 },
  knead: { frames: [KNEAD_PUSH, KNEAD_REACH], frameMs: 760 },
  arch: { frames: [ARCH], blink: { x: 12, y: 4 } },
  /** A moving pose, like walk: the cat creeps along in it. */
  stalk: { frames: [STALK_STEP, STALK_TOGETHER], frameMs: 700, blink: { x: 11, y: 6 } },
  lookup: { frames: [LOOK_TAIL_DOWN, LOOK_TAIL_UP], frameMs: 700, blink: { x: 11, y: 3 } },
};

const SNORE = ["kk.", ".k.", ".kk"] as const;
const HEART = [".p.p.", "ppppp", ".ppp.", "..p.."] as const;
const NOTICE = ["k", "k", "k", ".", "k"] as const;
const YARN = [".pp.", "pkpp", "ppkp", ".pp."] as const;
/** Over its head when it wonders about something. */
const QUESTION = [".kk.", "k..k", "...k", "..k.", "....", "..k."] as const;
/** A puff of dust kicked up behind a running cat. */
const DUST = [".k.", "kkk", ".k."] as const;
/** Earth flung back from a digging dog. */
const DIRT = ["..k.", "k..k", ".k.."] as const;
/** A sound wave in front of a barking dog; two of them, one after the other. */
const BARK = [".k.", "..k", "..k", ".k."] as const;
/** The ball the dog balances, in the roof colour. */
const BALL = [".rr.", "rrrr", "rrrr", ".rr."] as const;

/** `dark` is a patch of darker fur, `collar` a gold collar, `wood` a house wall and `roof` its roof (see FloorHome.css). */
export type PixelKind = "fur" | "eye" | "nose" | "dark" | "collar" | "wood" | "roof" | "light" | "shade";
/** `width` pixels of one kind in a row, starting at column `x`. */
export type PixelRun = { x: number; y: number; width: number; kind: PixelKind };

const KINDS: Record<string, PixelKind | undefined> = { k: "fur", e: "eye", p: "nose", d: "dark", c: "collar", w: "wood", r: "roof", l: "light", s: "shade" };

/** The rows as horizontal runs of one kind: the fewest rects to draw. */
export function spriteRuns(rows: readonly string[], firstRow = 0): PixelRun[] {
  const runs: PixelRun[] = [];
  rows.forEach((row, index) => {
    let current: PixelRun | null = null;
    for (const [x, char] of [...row].entries()) {
      const kind = KINDS[char];
      if (current && kind === current.kind && current.x + current.width === x) {
        current.width += 1;
        continue;
      }
      current = kind ? { x, y: firstRow + index, width: 1, kind } : null;
      if (current) runs.push(current);
    }
  });
  return runs;
}

/** The small pictures beside the cat. */
export const PROPS = { snore: SNORE, heart: HEART, notice: NOTICE, question: QUESTION, yarn: YARN, dust: DUST, bark: BARK, dirt: DIRT, ball: BALL } as const;
