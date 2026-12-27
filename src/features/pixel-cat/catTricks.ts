// The cat's party pieces, in the same grids as sprite.ts (`w` is the cardboard of its box): peeking
// out of a box, waving a paw, and a sneeze.
import type { PoseArt } from "./sprite.ts";

const BOX_HIDDEN = [
  "................",
  "................",
  "................",
  ".....k....k.....",
  "..ww.kkkkkk.ww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
] as const;
const BOX_PEEK = [
  "................",
  "................",
  ".....k....k.....",
  ".....kp..pk.....",
  "..wwkekkkkekww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
] as const;
const BOX_UP = [
  ".....k....k.....",
  ".....kp..pk.....",
  ".....kkkkkk.....",
  ".....kekkek.....",
  "..wwkkkppkkkww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
  "..wwwwwwwwwwww..",
] as const;
const WAVE_HIGH = [
  "..........k....k",
  "..........kp..pk",
  ".......p..kkkkkk",
  ".......kk.keekkp",
  ".......kkkkkkkk.",
  ".......kkkkkkk..",
  "......kkkkkkkk..",
  ".....kkkkkkk.k..",
  ".kkkkkkkkkkk.kk.",
] as const;
const WAVE_LOW = [
  "..........k....k",
  "..........kp..pk",
  "..........kkkkkk",
  ".....pk...keekkp",
  ".......kkkkkkkk.",
  ".......kkkkkkk..",
  "......kkkkkkkk..",
  ".....kkkkkkk.k..",
  ".kkkkkkkkkkk.kk.",
] as const;
const SNEEZE_IN = [
  ".........k....k.",
  ".........kp..pk.",
  ".........kkkkkk.",
  ".........keekkkp",
  ".........kkkkkk.",
  ".......kkkkkkk..",
  "......kkkkkkkk..",
  ".....kkkkkkk.k..",
  ".kkkkkkkkkkk.kk.",
] as const;
const SNEEZE_HOLD = [
  "........k....k..",
  "........kp..pk..",
  "........kkkkkkp.",
  "........keekkkk.",
  ".........kkkkkk.",
  ".......kkkkkkk..",
  "......kkkkkkkk..",
  ".....kkkkkkk.k..",
  ".kkkkkkkkkkk.kk.",
] as const;
const SNEEZE_OUT = [
  "................",
  "................",
  "................",
  "..........k...k.",
  "..........kpkpk.",
  ".......kkkkkkkk.",
  "......kkkkeekk.p",
  ".....kkkkkkkpp..",
  ".kkkkkkkkkkk.k.p",
] as const;

export const CAT_TRICKS = {
  box: { frames: [BOX_HIDDEN, BOX_PEEK, BOX_UP, BOX_PEEK], frameMs: 2800 },
  wave: { frames: [WAVE_HIGH, WAVE_LOW], frameMs: 420 },
  sneeze: { frames: [SNEEZE_IN, SNEEZE_HOLD, SNEEZE_OUT, SNEEZE_IN], frameMs: 1600 },
} satisfies Record<string, PoseArt>;
