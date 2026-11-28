// The little things the cat meets on the open island's floor, as pixel grids facing right (same
// letters as sprite.ts: `k` fur, `e` an eye, `p` pink). A toy is one picture, or two that swap.
import { PROPS } from "./sprite.ts";

export type ToyKind = "mouse" | "butterfly" | "yarn";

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

export const TOYS: Record<ToyKind, ToyArt> = {
  mouse: { frames: [MOUSE_STRIDE, MOUSE_TUCKED], moveMs: 150, idleMs: 520 },
  butterfly: { frames: [BUTTERFLY_UP, BUTTERFLY_DOWN], moveMs: 220, idleMs: 300 },
  yarn: { frames: [PROPS.yarn] },
};
