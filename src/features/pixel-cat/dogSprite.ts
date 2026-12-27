// The dog as pixel grids, facing right, drawn like the cat (sprite.ts): `k` fur, `d` a darker patch
// (the floppy ear), `e` an eye or the black nose, `p` pink (tongue, gums), `c` the collar. Every
// picture is SPRITE_WIDTH by SPRITE_HEIGHT, and a pose is one picture, or two that swap in turn.
import { DOG_TRICKS } from "./dogTricks.ts";
import type { PoseArt } from "./sprite.ts";

export type DogPose =
  | "walk" | "run" | "sit" | "alert" | "sniff" | "bark" | "bow" | "dig" | "roll"
  | "sleep" | "down" | "happy" | "growl" | "yawn" | "leap"
  | "scratch" | "tilt" | "howl" | "shake" | "beg" | "balance" | "wave" | "sneeze";

const STAND_TOP = [
  "................",
  "k.........kkk...",
  "kk.......kkkkkk.",
  ".k.......dkkekkk",
  ".kkkkkkkkdkkkkke",
  "..kkkkkkkkckkkk.",
  "..kkkkkkkkkkkk..",
] as const;
const WALK_STRIDE = [...STAND_TOP, "..k.k......k.k..", "..k.k......k.k.."] as const;
const WALK_TOGETHER = [...STAND_TOP, "...kk........kk.", "...k.........k.."] as const;
/** Stretched out in the air with the tongue flying: the gallop's long frame and the pounce. */
const LEAP = [
  "................",
  "k.........kkk...",
  "kk.......kkkkkk.",
  ".k.......dkkekkk",
  ".kkkkkkkkdkkkkke",
  "..kkkkkkkkckkpp.",
  "kkk.kkkkkkkkkkkk",
  ".kk..........kk.",
  "................",
] as const;

/*
 * The gallop, four frames: stretched out, landing on the front paws, legs gathered under the body,
 * then pushing off the hind paws. The head stays put so it reads as one dog running.
 */
const gallop = (legs: readonly string[]) => [
  "................",
  "..........kkk...",
  "k........kkkkkk.",
  "kk.......dkkekkk",
  ".kkkkkkkkdkkkkke",
  ...legs,
];
const GALLOP_REACH = gallop(["..kkkkkkkkckkpp.", ".kkkkkkkkkkkkk..", ".kk..........kk.", "kk............kk"]);
const GALLOP_LAND = gallop(["..kkkkkkkkckkpp.", "..kkkkkkkkkkkk..", "kkk.........k.k.", "............k.k."]);
const GALLOP_GATHER = gallop(["..kkkkkkkkckkpp.", "..kkkkkkkkkkkk..", "....kk....kk....", ".....kk..kk....."]);
const GALLOP_PUSH = gallop(["..kkkkkkkkckkpp.", "..kkkkkkkkkkkk..", "..kk.........kk.", "..k............."]);

const SIT_HEAD = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkkkke",
] as const;
const SIT_BODY = ["........kkkckkk.", ".......kkkkkkkk."] as const;
const TAIL_FLAT = ["....kkkkkkkkkk..", "kkkkkkkkkkk.kk.."] as const;
const TAIL_UP = ["k...kkkkkkkkkk..", "kkkkkkkkkkk.kk.."] as const;
const sit = (tail: readonly string[]) => [...SIT_HEAD, ...SIT_BODY, ...tail];

/** Ears pricked, the head up: listening. */
const ALERT_HEAD = [
  ".........d......",
  ".........dkkk...",
  ".........dkkkkk.",
  ".........kkkekkk",
  ".........kkkkkke",
] as const;
const alert = (tail: readonly string[]) => [...ALERT_HEAD, ...SIT_BODY, ...tail];

/** Tongue out and the eyes shut to a line: delighted. */
const HAPPY_HEAD = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkeekk",
  ".........dkkkkke",
] as const;
const HAPPY_BODY = ["........kkkckpk.", ".......kkkkkkkk."] as const;
const happy = (tail: readonly string[]) => [...HAPPY_HEAD, ...HAPPY_BODY, ...tail];

const YAWN_HEAD = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkeekk",
  ".........dkkkkpp",
] as const;
const YAWN_WIDE = [...YAWN_HEAD, "........kkkckpp.", ".......kkkkkkkk.", ...TAIL_FLAT] as const;
const YAWN_SMALL = [...SIT_HEAD.slice(0, 3), ".........dkkeekk", ".........dkkkkkp", ...SIT_BODY, ...TAIL_FLAT] as const;

/** Standing with the head up and the mouth open, then shut: a bark. */
const BARK_OPEN = [
  "................",
  "k.........kkk...",
  "kk.......kkkkkke",
  ".k.......dkkekpp",
  ".kkkkkkkkdkkkkkk",
  "..kkkkkkkkckkkk.",
  "..kkkkkkkkkkkk..",
  "..k.k......k.k..",
  "..k.k......k.k..",
] as const;

/** Head low to the ground, nose down, the legs under it: sniffing out something. */
const SNIFF_TOP = [
  "................",
  "k...............",
  "kk..............",
  ".kkkkkkkkk......",
  "..kkkkkkkkkkk...",
  "..kkkkkkkkkckkk.",
] as const;
const SNIFF_STEP = [...SNIFF_TOP, "..k.k....dkkekkk", "..k.k.....kkkkke", "..k.k....k.k...."] as const;
const SNIFF_TOGETHER = [...SNIFF_TOP, "...kk....dkkekkk", "...k......kkkkke", "...k.....k.k...."] as const;

/** Play bow: the front down on its paws, the back end and the wagging tail up. */
const BOW_TOP = [
  "................",
  "................",
] as const;
const BOW_WAG_LEFT = [
  ...BOW_TOP,
  "k...............",
  "kk..............",
  ".kkkkkk.........",
  "..kkkkkkkkk.....",
  "..kkkkkkkkkdkkk.",
  "..k.k.....kkkkke",
  "..k.k.....k.k...",
] as const;
const BOW_WAG_RIGHT = [
  ...BOW_TOP,
  "..k.............",
  "..kk............",
  ".kkkkkk.........",
  "..kkkkkkkkk.....",
  "..kkkkkkkkkdkkk.",
  "..k.k.....kkkkke",
  "..k.k.....k.k...",
] as const;

/** Front paws raking at the ground, one then the other. */
const DIG_ONE = [
  "................",
  "................",
  "k...............",
  "kk......kkkk....",
  ".kkkkkkkkkkkkk..",
  "..kkkkkkkkkdkkk.",
  "..kkkkkkkkkkkke.",
  "..k.k.....kk.k..",
  "..k.k....kk..k..",
] as const;
const DIG_OTHER = [
  "................",
  "................",
  "k...............",
  "kk......kkkk....",
  ".kkkkkkkkkkkkk..",
  "..kkkkkkkkkdkkk.",
  "..kkkkkkkkkkkke.",
  "..k.k.....k..kk.",
  "..k.k.......kk..",
] as const;

/** On its back with the paws in the air and the tongue out, wiggling. */
const roll = (legs: string) => [
  "................",
  "................",
  "................",
  legs + "....dkk.",
  legs + "...dkkke",
  ".kkkkkkkkkkkkkkk",
  ".kkkkkkkkkkkkkpp",
  "..kkkkkkkkkkkk..",
  "...kkkkkkkkkk...",
];
const ROLL_LEFT = roll("k.k.k.k.");
const ROLL_RIGHT = roll(".k.k.k.k");

/** Curled up with the nose under the tail, the ear flat. */
const SLEEP = [
  "................",
  "................",
  "................",
  "................",
  "....kkkkkk......",
  "..kkkkkkkkkkkk..",
  ".kkkkkkkkkkdkkk.",
  ".kkkkkkkkkkdeekk",
  "..kkkkkkkkkkkkk.",
] as const;

/** Lying down with the front paws out and the head up: the tail swings. */
const DOWN_TAIL_UP = [
  "................",
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  "k........dkkkkke",
  "kk.kkkkkkkkckkk.",
  ".kkkkkkkkkkkkkkk",
  ".kkkkkkkkkkkkkk.",
] as const;
const DOWN_TAIL_FLAT = [
  "................",
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkkkke",
  "..kkkkkkkkkckkk.",
  "kkkkkkkkkkkkkkkk",
  ".kkkkkkkkkkkkkk.",
] as const;

/** Hackles up and ears flat, low and stiff, the lip raised over the gums: a growl. */
const GROWL_STIFF = [
  "................",
  "................",
  "k.d.d.d.........",
  "kkkkkkkkk.......",
  ".kkkkkkkkkkkkk..",
  "..kkkkkkkkkdkkk.",
  "..kkkkkkkkkkkke.",
  "..k.k.....kkpk..",
  "..k.k.....k.k...",
] as const;
const GROWL_SHAKE = [
  "................",
  "................",
  ".k.d.d.d........",
  "kkkkkkkkk.......",
  ".kkkkkkkkkkkkk..",
  "..kkkkkkkkkdkkk.",
  "..kkkkkkkkkkkke.",
  "..k.k.....kkpk..",
  "..k.k.....k.k...",
] as const;

/** Sitting, a hind leg up at the neck and the eyes shut with the effort: scratching an itch. */
const SCRATCH_HEAD = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkeekk",
  ".........dkkkkke",
] as const;
const SCRATCH_UP = [...SCRATCH_HEAD, ".....kk.kkkckkk.", ".....kkkkkkkkkk.", ...TAIL_FLAT] as const;
const SCRATCH_DOWN = [...SCRATCH_HEAD, ".......kkkckkkk.", "......kkkkkkkkk.", ...TAIL_UP] as const;

/** Sitting with the head cocked to one side, then the other: what was that? */
const TILT_LEFT = [
  "................",
  ".........d.kk...",
  ".........dkkkkk.",
  ".........kkkekkk",
  ".........dkkkkke",
  ...SIT_BODY,
  ...TAIL_UP,
] as const;
const TILT_RIGHT = [
  "................",
  "..........kk..d.",
  "..........kkkkd.",
  ".........kkkekkk",
  "..........kkkkke",
  ...SIT_BODY,
  ...TAIL_FLAT,
] as const;

/** The head thrown back and the mouth open at the sky: a long howl. */
const HOWL_OPEN = [
  "...........kp...",
  "..........kkkk..",
  ".........dkkekk.",
  ".........dkkkkk.",
  "........kkkkkk..",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  ...TAIL_FLAT,
] as const;
const HOWL_SHUT = [
  "...........kk...",
  "..........kkkk..",
  ".........dkkekk.",
  ".........dkkkkk.",
  "........kkkkkk..",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  ...TAIL_UP,
] as const;

/** Standing and shaking the water off: the whole body blurs to one side, then the other. */
const SHAKE_LEFT = [
  "................",
  ".k........kkk...",
  "kk.......kkkkkk.",
  "kk.......dkkekkk",
  "kkkkkkkkkdkkkkke",
  "kkkkkkkkkkckkk..",
  ".kkkkkkkkkkkkk..",
  ".k.k.......k.k..",
  ".k.k.......k.k..",
] as const;
const SHAKE_RIGHT = [
  "................",
  "k.........kkk...",
  ".k.......kkkkkk.",
  ".k.......dkkekkk",
  "..kkkkkkkdkkkkke",
  "..kkkkkkkkkkkkkk",
  "...kkkkkkkkkkkk.",
  "...k.k.....k.k..",
  "...k.k.....k.k..",
] as const;

/** Sitting up tall on its haunches, the front paws held out and the tongue showing: begging. */
const BEG_PAWS_OUT = [
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkpkke",
  "........kkkckkk.",
  ".......kkkkkkkkk",
  ".......kkkkkkkk.",
  "....kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const BEG_PAWS_DOWN = [
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkkkke",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  "......kkkkkkkkkk",
  "....kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;

const EYE = { x: 12, y: 3 } as const;

export const DOG_POSES: Record<DogPose, PoseArt> = {
  ...DOG_TRICKS,
  walk: { frames: [WALK_STRIDE, WALK_TOGETHER], frameMs: 480, blink: EYE },
  run: { frames: [GALLOP_REACH, GALLOP_LAND, GALLOP_GATHER, GALLOP_PUSH], frameMs: 360 },
  sit: { frames: [sit(TAIL_FLAT), sit(TAIL_UP)], frameMs: 700, blink: EYE },
  /** Watching the cat or the cursor: ears up and a quick tail. */
  alert: { frames: [alert(TAIL_UP), alert(TAIL_FLAT)], frameMs: 360, blink: { x: 12, y: 3 } },
  sniff: { frames: [SNIFF_STEP, SNIFF_TOGETHER], frameMs: 520 },
  bark: { frames: [WALK_STRIDE, BARK_OPEN], frameMs: 340 },
  bow: { frames: [BOW_WAG_LEFT, BOW_WAG_RIGHT], frameMs: 240 },
  dig: { frames: [DIG_ONE, DIG_OTHER], frameMs: 200 },
  roll: { frames: [ROLL_LEFT, ROLL_RIGHT], frameMs: 380 },
  sleep: { frames: [SLEEP] },
  down: { frames: [DOWN_TAIL_UP, DOWN_TAIL_FLAT], frameMs: 600, blink: { x: 12, y: 4 } },
  happy: { frames: [happy(TAIL_FLAT), happy(TAIL_UP)], frameMs: 300 },
  growl: { frames: [GROWL_STIFF, GROWL_SHAKE], frameMs: 140 },
  yawn: { frames: [YAWN_WIDE, YAWN_SMALL], frameMs: 1600 },
  leap: { frames: [LEAP], blink: EYE },
  scratch: { frames: [SCRATCH_UP, SCRATCH_DOWN], frameMs: 130 },
  tilt: { frames: [TILT_LEFT, TILT_RIGHT], frameMs: 900, blink: EYE },
  howl: { frames: [HOWL_OPEN, HOWL_SHUT], frameMs: 1100 },
  shake: { frames: [SHAKE_LEFT, SHAKE_RIGHT], frameMs: 90 },
  beg: { frames: [BEG_PAWS_OUT, BEG_PAWS_DOWN], frameMs: 420, blink: { x: 12, y: 2 } },
};
