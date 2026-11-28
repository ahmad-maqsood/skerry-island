import { useEffect, useRef, useState, type RefObject } from "react";
import { listenCursorLeftIsland } from "./api";
import { CAT_WIDTH, positionAt, type Facing } from "./brain";
import {
  FLOOR_RESUME_STEP, FLOOR_START, floorCursorFrame, floorFrame, settleToy, type FloorFrame,
} from "./floorBrain";
import { prefersReducedMotion } from "./useCatBrain";

/** How long the cat sits up with a "!" when the cursor arrives. */
const NOTICE_MS = 450;
/** How often it looks at the cursor again. */
const LOOK_MS = 120;
/** A movement smaller than this still counts as resting, so petting survives a shaky hand. */
const STILL_PX = 3;
/** The cursor this far above the floor (unscaled px), or just below it, still counts as on it. */
const REACH_ABOVE = 8;
const REACH_BELOW = 4;

/**
 * Runs the cat on the open island's floor: its routine, toys included, until the cursor comes
 * down to the floor; then it watches, chases and plays with the cursor, and goes back to its
 * routine once the cursor leaves. It is one instance for every tab (the shell mounts it, outside
 * the page), so the cat carries on where it was when the page changes. Nothing runs while
 * `active` is false or with reduced motion.
 */
export function useFloorCat(laneRef: RefObject<HTMLDivElement | null>, active: boolean): FloorFrame {
  const [frame, setFrame] = useState<FloorFrame>(FLOOR_START);
  // The move under way, to tell where the cat and its toy are when something interrupts it.
  const motion = useRef({ from: 0, toyFrom: 0, frame: FLOOR_START, startedAt: 0 });
  const step = useRef(0);

  useEffect(() => {
    const lane = laneRef.current;
    if (!active || !lane || prefersReducedMotion()) return;
    // The cursor is seen on the whole open island, since the lane itself takes no pointer events.
    const panel = lane.closest<HTMLElement>(".island__expanded") ?? lane.parentElement ?? lane;
    let routineTimer = 0;
    let lookTimer = 0;
    let noticeUntil = 0;
    let cursor: { x: number; restX: number; restSince: number } | null = null;

    const travel = () => Math.max(0, lane.offsetWidth - CAT_WIDTH);
    const elapsed = () => performance.now() - motion.current.startedAt;
    const here = () => positionAt(motion.current.from, motion.current.frame.x, motion.current.frame.moveMs, elapsed());
    const toyHere = () => {
      const { toyFrom, frame: moving } = motion.current;
      return moving.toy ? positionAt(toyFrom, moving.toy.x, moving.toy.moveMs, elapsed()) : 0;
    };
    const show = (next: FloorFrame) => {
      motion.current = { from: here(), toyFrom: toyHere(), frame: next, startedAt: performance.now() };
      setFrame(next);
    };
    const stop = (): FloorFrame => {
      const { toy, ...cat } = motion.current.frame;
      return { ...cat, x: here(), moveMs: 0, arc: 0, toy: toy ? { ...toy, x: toyHere(), moveMs: 0 } : null };
    };

    // Screen px to floor px. The island is scaled (Appearance → Size), so the box is measured.
    const toFloor = (screenX: number, box: DOMRect) => ((screenX - box.left) * lane.offsetWidth) / box.width;

    const runRoutine = () => {
      const { frame: now } = motion.current;
      const { frame: next, holdMs } = floorFrame(step.current, here(), now.facing, travel(), now.toy);
      show(next);
      routineTimer = window.setTimeout(() => {
        step.current += 1;
        runRoutine();
      }, holdMs);
    };

    const look = () => {
      if (!cursor || performance.now() < noticeUntil) return;
      const now = motion.current.frame;
      const facing: Facing = now.facing;
      const next = floorCursorFrame(cursor.x, here(), facing, performance.now() - cursor.restSince, travel(), now.toy);
      // Only a change is applied: restarting the same move or pose would make it stutter.
      const sameMove = next.moveMs > 0 && Math.abs(next.x - now.x) < 1;
      const sameStay = next.moveMs === 0 && now.moveMs === 0;
      if (next.pose === now.pose && next.facing === now.facing && next.prop === now.prop && (sameMove || sameStay)) return;
      // A run closing in keeps running to its target rather than dropping to a walk at the end.
      if (sameMove && now.pose === "run" && next.pose === "walk") return;
      show(next);
    };

    const leave = () => {
      if (!cursor) return;
      cursor = null;
      window.clearInterval(lookTimer);
      step.current = FLOOR_RESUME_STEP;
      show(stop());
      runRoutine();
    };

    const move = (event: PointerEvent) => {
      const box = lane.getBoundingClientRect();
      if (!box.width) return;
      const scale = box.width / lane.offsetWidth;
      if (event.clientY < box.top - REACH_ABOVE * scale || event.clientY > box.bottom + REACH_BELOW * scale) {
        leave();
        return;
      }
      const x = toFloor(event.clientX, box);
      const now = performance.now();
      if (!cursor) {
        window.clearTimeout(routineTimer);
        cursor = { x, restX: x, restSince: now };
        noticeUntil = now + NOTICE_MS;
        const at = here();
        const { toy } = motion.current.frame;
        // A toy in play steps aside: it stays where it got to and fades.
        show({ pose: "alert", x: at, moveMs: 0, facing: x < at + CAT_WIDTH / 2 ? -1 : 1, prop: "notice", arc: 0, toy: toy ? settleToy(toy, toyHere()) : null });
        lookTimer = window.setInterval(look, LOOK_MS);
        return;
      }
      const moved = Math.abs(x - cursor.restX) > STILL_PX;
      cursor = { x, restX: moved ? x : cursor.restX, restSince: moved ? now : cursor.restSince };
    };

    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listenCursorLeftIsland(leave)
      .then((stopListening) => {
        if (disposed) stopListening();
        else unlisten = stopListening;
      })
      .catch(() => { /* Outside Tauri the page's own pointerleave is enough. */ });

    panel.addEventListener("pointermove", move);
    panel.addEventListener("pointerleave", leave);
    // One tick late, so the first position is painted before the first move starts from it.
    routineTimer = window.setTimeout(runRoutine, 60);

    return () => {
      disposed = true;
      unlisten?.();
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerleave", leave);
      window.clearTimeout(routineTimer);
      window.clearInterval(lookTimer);
      cursor = null;
      show(stop());
    };
  }, [active, laneRef]);

  return frame;
}
