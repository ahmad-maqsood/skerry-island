import { useEffect, useRef, useState, type RefObject } from "react";
import { listenCursorLeftIsland } from "./api";
import {
  CAT_WIDTH, cursorFrame, homeFrame, positionAt, RESUME_STEP, routineFrame, TRAVEL, type CatFrame, type Facing,
} from "./brain";
import { BAR_DOG_RESUME_STEP, dogCursorFrame, dogHomeFrame, dogRoutineFrame } from "./barDog";
import { PIXEL_CAT_LANE_WIDTH, type BarPet } from "./model";
import { listenPetMood, NAP_STEP, petsSleepy, REACTION_STEPS, takeReaction, type ReactionStep } from "./reactions";
import { freeLeftEdge } from "./room";

/** How long the cat sits up with a "!" when the cursor arrives. */
const NOTICE_MS = 450;
/** How often it looks at the cursor again. */
const LOOK_MS = 120;
/** A movement smaller than this still counts as resting, so petting survives a shaky hand. */
const STILL_PX = 3;

/** What each pet does on the bar: its routine, how it answers the cursor, and how it gets back to its lane. */
const BRAINS = {
  cat: { routine: routineFrame, cursor: cursorFrame, home: homeFrame, resumeStep: RESUME_STEP },
  dog: { routine: dogRoutineFrame, cursor: dogCursorFrame, home: dogHomeFrame, resumeStep: BAR_DOG_RESUME_STEP },
} as const;

const START: CatFrame<string> = { pose: "sit", x: 0, moveMs: 0, facing: 1, prop: null };
const STILL: CatFrame<string> = { ...START, x: TRAVEL / 2 };

/**
 * Runs the cat (or, for `pet` "dog", the dog): its routine, until the cursor is over the collapsed bar around `laneRef`; then it
 * watches, chases and plays with the cursor, and goes back to its routine once the cursor leaves.
 * A charger or a finished todo interrupts the routine for a moment, and a low battery puts the pet
 * to sleep until the cursor wakes it (reactions.ts).
 * Nothing runs while `active` is false or while `still` holds the cat in the middle of its lane.
 */
export function useCatBrain(laneRef: RefObject<HTMLDivElement | null>, active: boolean, still: boolean, pet: BarPet = "cat"): CatFrame<string> {
  const [frame, setFrame] = useState<CatFrame<string>>(START);
  // The move under way, to tell where the cat is when something interrupts it.
  const motion = useRef({ from: START.x, frame: START, startedAt: 0 });
  const step = useRef(0);

  useEffect(() => {
    const lane = laneRef.current;
    if (!active || !lane || still) return;
    const brain = BRAINS[pet];
    const bar = lane.parentElement ?? lane;
    let routineTimer = 0;
    let lookTimer = 0;
    let noticeUntil = 0;
    let cursor: { x: number; restX: number; restSince: number } | null = null;

    const here = () => {
      const { from, frame: moving, startedAt } = motion.current;
      return positionAt(from, moving.x, moving.moveMs, performance.now() - startedAt);
    };
    const show = (next: CatFrame<string>) => {
      motion.current = { from: here(), frame: next, startedAt: performance.now() };
      setFrame(next);
    };
    const stop = (): CatFrame<string> => ({ ...motion.current.frame, x: here(), moveMs: 0 });

    // Screen px to lane px. The bar is scaled (Appearance → Size), so the box is measured.
    const toLane = (screenX: number, box: DOMRect) => ((screenX - box.left) * PIXEL_CAT_LANE_WIDTH) / box.width;
    // Read on every look: the text beside the lane changes while the cursor is there.
    const leftLimit = () => {
      const box = lane.getBoundingClientRect();
      const edge = freeLeftEdge(lane);
      return edge === null || !box.width ? 0 : Math.min(0, toLane(edge, box));
    };

    const runRoutine = () => {
      const { frame: next, holdMs } = brain.routine(step.current, here(), motion.current.frame.facing);
      show(next);
      routineTimer = window.setTimeout(() => {
        step.current += 1;
        runRoutine();
      }, holdMs);
    };

    const hold = (step: ReactionStep) => show({ ...motion.current.frame, pose: step.pose, prop: step.prop, x: here(), moveMs: 0 });
    const playSteps = (steps: readonly ReactionStep[], index: number) => {
      if (index >= steps.length) {
        rest();
        return;
      }
      hold(steps[index]);
      routineTimer = window.setTimeout(() => playSteps(steps, index + 1), steps[index].ms);
    };
    /** What the pet does with no cursor about: a reaction still to play, a nap, or its routine. */
    const rest = () => {
      window.clearTimeout(routineTimer);
      const reaction = takeReaction("bar");
      if (reaction) playSteps(REACTION_STEPS[reaction], 0);
      else if (petsSleepy()) hold(NAP_STEP);
      else runRoutine();
    };
    // With the cursor there, `leave` picks the mood up afterwards.
    const moodChanged = () => { if (!cursor) rest(); };

    const look = () => {
      if (!cursor || performance.now() < noticeUntil) return;
      const facing: Facing = motion.current.frame.facing;
      const next = brain.cursor(cursor.x, here(), facing, performance.now() - cursor.restSince, leftLimit());
      const now = motion.current.frame;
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
      step.current = brain.resumeStep;
      const home = brain.home(here());
      if (!home) {
        show(stop());
        rest();
        return;
      }
      show(home);
      routineTimer = window.setTimeout(rest, home.moveMs);
    };

    const move = (event: PointerEvent) => {
      const box = lane.getBoundingClientRect();
      if (!box.width) return;
      const x = toLane(event.clientX, box);
      const now = performance.now();
      if (!cursor) {
        window.clearTimeout(routineTimer);
        cursor = { x, restX: x, restSince: now };
        noticeUntil = now + NOTICE_MS;
        const at = here();
        show({ pose: "alert", x: at, moveMs: 0, facing: x < at + CAT_WIDTH / 2 ? -1 : 1, prop: "notice" });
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

    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerleave", leave);
    // One tick late, so the first position is painted before the first move starts from it.
    routineTimer = window.setTimeout(rest, 60);
    const unlistenMood = listenPetMood(moodChanged);

    return () => {
      disposed = true;
      unlisten?.();
      unlistenMood();
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerleave", leave);
      window.clearTimeout(routineTimer);
      window.clearInterval(lookTimer);
      show(stop());
    };
  }, [active, laneRef, still, pet]);

  return still ? STILL : frame;
}
