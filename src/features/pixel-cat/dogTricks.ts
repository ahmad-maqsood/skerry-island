// The dog's party pieces, in the same grids as dogSprite.ts: balancing a ball on its head (the ball
// itself bounces in CSS, see PixelCat.css), offering a paw, and a sneeze.
import type { PoseArt } from "./sprite.ts";

const BALANCE_STILL = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkkkke",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  "....kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const BALANCE_WAG = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkekkk",
  ".........dkkkkke",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  "k...kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const WAVE_HIGH = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".....kk..dkkeekk",
  ".....kk..dkkkkke",
  "......kkkkkckpk.",
  ".......kkkkkkkk.",
  "....kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const WAVE_LOW = [
  "................",
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkeekk",
  ".........dkkkkke",
  "....kkkkkkkckpk.",
  "....kk.kkkkkkkk.",
  "k...kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const SNEEZE_IN = [
  "..........kkk...",
  ".........kkkkkk.",
  ".........dkkeekk",
  ".........dkkkkk.",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  ".......kkkkkkk..",
  "....kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const SNEEZE_HOLD = [
  ".........kkk....",
  "........kkkkkk..",
  "........dkkeekke",
  "........dkkkkkk.",
  "........kkkckkk.",
  ".......kkkkkkkk.",
  ".......kkkkkkk..",
  "k...kkkkkkkkkk..",
  "kkkkkkkkkkk.kk..",
] as const;
const SNEEZE_OUT = [
  "................",
  "................",
  "................",
  "........kkk.....",
  ".......kkkkkk...",
  ".......dkkeekk.p",
  "....kkkdkkkkkpp.",
  "..kkkkkkkckkk..p",
  "kkkkkkkkkkk.kk..",
] as const;

export const DOG_TRICKS = {
  balance: { frames: [BALANCE_STILL, BALANCE_WAG], frameMs: 500, blink: { x: 12, y: 3 } },
  wave: { frames: [WAVE_HIGH, WAVE_LOW], frameMs: 380 },
  sneeze: { frames: [SNEEZE_IN, SNEEZE_HOLD, SNEEZE_OUT, SNEEZE_IN], frameMs: 1600 },
} satisfies Record<string, PoseArt>;
