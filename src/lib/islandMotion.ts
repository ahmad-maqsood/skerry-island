// When the island's shape is animating (opening, closing, resizing for another page). Polls whose
// answer re-renders the whole island skip a tick meanwhile: a render landing mid-motion is a
// dropped frame, and the next tick comes soon enough. Set by useMotionLayer (windows/island).
let movingUntil = 0;

/** Notes that the island's shape animates for the next `ms`. */
export function noteIslandMotion(ms: number) {
  movingUntil = Math.max(movingUntil, performance.now() + ms);
}

// The end of the noted time is the spring's last hair of movement and a few spare frames: work put
// off for the motion can start this much earlier without being seen to wait.
const SETTLING_TAIL_MS = 290;

/** How long work that redraws should wait for the island's shape; 0 when it is at rest. */
export function islandSettleDelay() {
  return Math.max(0, movingUntil - SETTLING_TAIL_MS - performance.now());
}

/** Whether the island's shape is animating now. */
export function isIslandMoving() {
  return performance.now() < movingUntil;
}
