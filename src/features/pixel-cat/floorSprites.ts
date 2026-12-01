// The little things the pets meet on the open island's floor, as pixel grids facing right (same
// letters as sprite.ts: `k` fur, `e` an eye, `p` pink, `r` the roof colour). A toy is one picture,
// or two that swap.
import { PROPS } from "./sprite.ts";

export type ToyKind = "mouse" | "butterfly" | "yarn" | "dot" | "feather" | "ball" | "bone";

export type ToyArt = {
  frames: readonly (readonly string[])[];
  /** How long one swap of the two frames takes when the toy is on the move, and when it is not. */
  moveMs?: number;
  idleMs?: number;
};

const MOUSE_STRIDE = ["....kk..", ".kkkkekp", "pkkkkkk.", "..k..k.."] as const;
const MOUSE_TUCKED = ["....kk..", ".kkkkekp", "pkkkkkk.", "...kk..."] as const;
const BUTTERFLY_UP = ["k...k", "kp.pk", ".kkk.", "..k.."] as const;
const BUTTERFLY_DOWN = [".....", ".kkk.", "kp.pk", "k...k"] as const;

/** A feather tilting one way, then the other, as it drifts. The quill is pink. */
const FEATHER_LEFT = [".....k", "...kkk", "..kkk.", ".kkk..", "pk...."] as const;
const FEATHER_RIGHT = ["k.....", "kkk...", ".kkk..", "..kkk.", "....kp"] as const;
/** The red dot of a laser pointer: it is drawn in the cat's pink and glows in CSS. */
const DOT = ["pp", "pp"] as const;
/** The dog's ball, in the roof colour (`r`), and a bone it digs up and buries. */
const BALL = [".rr.", "rrrr", "rrrr", ".rr."] as const;
const BONE = ["kk....kk", ".kkkkkk.", "kk....kk"] as const;

export const TOYS: Record<ToyKind, ToyArt> = {
  mouse: { frames: [MOUSE_STRIDE, MOUSE_TUCKED], moveMs: 150, idleMs: 520 },
  butterfly: { frames: [BUTTERFLY_UP, BUTTERFLY_DOWN], moveMs: 220, idleMs: 300 },
  yarn: { frames: [PROPS.yarn] },
  dot: { frames: [DOT] },
  feather: { frames: [FEATHER_LEFT, FEATHER_RIGHT], moveMs: 260, idleMs: 900 },
  ball: { frames: [BALL] },
  bone: { frames: [BONE] },
};
