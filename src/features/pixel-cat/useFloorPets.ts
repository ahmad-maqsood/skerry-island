import { useEffect, useRef, useState, type RefObject } from "react";
import { listenCursorLeftIsland } from "./api";
import { CAT_WIDTH, positionAt } from "./brain";
import { settleToy } from "./floorBrain";
import type { PixelCatCall } from "./model";
import { answerFrame, noticeFrame, pickedByKey, whoComes, type Callees } from "./petCall";
import { advance, newDirector, startFrame, stillFrame, type Director } from "./petDirector";
import type { Pet, PetsFrame } from "./petTypes";
import { floorMoodFrame, listenPetMood, NAP_STEP, petsSleepy, REACTION_STEPS, takeReaction, type ReactionStep } from "./reactions";

/** How long a pet sits up with a "!" when the cursor arrives. */
const NOTICE_MS = 450;
/** How often the pets look at the cursor again. */
const LOOK_MS = 120;
/** A movement smaller than this still counts as resting, so petting survives a shaky hand. */
const STILL_PX = 3;
/** The cursor this far above the floor (unscaled px), or just below it, still counts as on it. */
const REACH_ABOVE = 8;
const REACH_BELOW = 4;

type Cursor = { x: number; restX: number; restSince: number; who: Callees };

/**
 * Runs the pets on the open island's floor: the cat alone, the dog alone with its house
 * (`withCat` off), or both with a house each (`withDog`), through their acts (petScenes.ts) until the cursor comes down to the floor; then the
 * ones it calls (`call`, or Shift for the dog and Ctrl for the cat) come out to watch, chase and play
 * with it, and the acts go on once the cursor leaves. A charger, a finished todo or a low battery
 * interrupts them too (reactions.ts). It is one instance for every tab (the shell
 * mounts it, outside the page). Nothing runs while `active` is false or while `still` holds them.
 */
export function useFloorPets(laneRef: RefObject<HTMLDivElement | null>, active: boolean, still: boolean, withDog: boolean, call: PixelCatCall, withCat = true): PetsFrame {
  const director = useRef<Director>(newDirector(withDog, withCat));
  const [frame, setFrame] = useState<PetsFrame>(() => startFrame(director.current.pets));
  // The move under way, to tell where the pets and the toy are when something interrupts it.
  const motion = useRef({ from: { cat: 0, dog: 0 }, toyFrom: 0, frame, startedAt: 0 });
  const callRef = useRef(call);
  callRef.current = call;

  // A pet switched on or off: a fresh start.
  useEffect(() => {
    director.current = newDirector(withDog, withCat);
    const start = startFrame(director.current.pets);
    motion.current = { from: { cat: start.cat.x, dog: start.dog.x }, toyFrom: 0, frame: start, startedAt: performance.now() };
    setFrame(start);
  }, [withDog, withCat]);

  useEffect(() => {
    const lane = laneRef.current;
    if (!active || !lane || still) return;
    // The cursor is seen on the whole open island, since the lane itself takes no pointer events.
    const panel = lane.closest<HTMLElement>(".island__expanded") ?? lane.parentElement ?? lane;
    let routineTimer = 0;
    let lookTimer = 0;
    let noticeUntil = 0;
    let cursor: Cursor | null = null;

    const travel = () => Math.max(0, lane.offsetWidth - CAT_WIDTH);
    const elapsed = () => performance.now() - motion.current.startedAt;
    const here = (pet: Pet) => {
      const { from, frame: moving } = motion.current;
      return positionAt(from[pet], moving[pet].x, moving[pet].moveMs, elapsed());
    };
    const toyHere = () => {
      const { toyFrom, frame: moving } = motion.current;
      return moving.toy ? positionAt(toyFrom, moving.toy.x, moving.toy.moveMs, elapsed()) : 0;
    };
    const show = (next: PetsFrame) => {
      motion.current = { from: { cat: here("cat"), dog: here("dog") }, toyFrom: toyHere(), frame: next, startedAt: performance.now() };
      setFrame(next);
    };
    /** Everything where it has got to now, standing still. */
    const stop = (): PetsFrame => {
      const now = motion.current.frame;
      return {
        cat: { ...now.cat, x: here("cat"), moveMs: 0, arc: 0 },
        dog: { ...now.dog, x: here("dog"), moveMs: 0, arc: 0 },
        toy: now.toy ? { ...now.toy, x: toyHere(), moveMs: 0 } : null,
        fx: now.fx,
      };
    };

    // Screen px to floor px. The island is scaled (Appearance → Size), so the box is measured.
    const toFloor = (screenX: number, box: DOMRect) => ((screenX - box.left) * lane.offsetWidth) / box.width;

    const runActs = () => {
      const next = advance(director.current, travel());
      director.current = next.director;
      show(next.frame);
      routineTimer = window.setTimeout(runActs, next.holdMs);
    };

    /** Stops the acts where everyone stands, so they can go on from there later. */
    const settle = () => {
      const now = stop();
      // Whoever is out sits for a moment.
      const sit = <T extends { presence: string }>(pet: T): T => (pet.presence === "home" ? pet : { ...pet, presence: "out", pose: "sit", prop: null });
      const settled: PetsFrame = { cat: sit(now.cat), dog: sit(now.dog), toy: null, fx: null };
      director.current = { ...director.current, pets: { cat: settled.cat, dog: settled.dog, toy: null }, queue: [] };
      return settled;
    };
    const hold = (step: ReactionStep) => show(floorMoodFrame(motion.current.frame, step));
    const playSteps = (steps: readonly ReactionStep[], index: number) => {
      if (index >= steps.length) {
        rest();
        return;
      }
      hold(steps[index]);
      routineTimer = window.setTimeout(() => playSteps(steps, index + 1), steps[index].ms);
    };
    /** What the pets do with no cursor about: a reaction still to play, a nap, or their acts. */
    const rest = () => {
      window.clearTimeout(routineTimer);
      const reaction = takeReaction("floor");
      if (!reaction && !petsSleepy()) {
        runActs();
        return;
      }
      show(settle());
      if (reaction) playSteps(REACTION_STEPS[reaction], 0);
      else hold(NAP_STEP);
    };
    // With the cursor there, `leave` picks the mood up afterwards.
    const moodChanged = () => { if (!cursor) rest(); };

    const look = () => {
      if (!cursor || performance.now() < noticeUntil) return;
      const now = motion.current.frame;
      const next = answerFrame(now, { cat: here("cat"), dog: here("dog") }, cursor.x, performance.now() - cursor.restSince, cursor.who, travel());
      if (next) show({ ...next, toy: now.toy });
    };

    const leave = () => {
      if (!cursor) return;
      cursor = null;
      window.clearInterval(lookTimer);
      show(settle());
      rest();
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
      const who = whoComes(callRef.current, withDog, pickedByKey(event.shiftKey, event.ctrlKey), withCat);
      if (!cursor) {
        window.clearTimeout(routineTimer);
        cursor = { x, restX: x, restSince: now, who };
        noticeUntil = now + NOTICE_MS;
        const stopped = stop();
        // A toy in play steps aside: it stays where it got to and fades.
        const toy = stopped.toy ? settleToy(stopped.toy, stopped.toy.x) : null;
        show({ ...noticeFrame(stopped, { cat: stopped.cat.x, dog: stopped.dog.x }, x, who), toy });
        lookTimer = window.setInterval(look, LOOK_MS);
        return;
      }
      const moved = Math.abs(x - cursor.restX) > STILL_PX;
      cursor = { x, restX: moved ? x : cursor.restX, restSince: moved ? now : cursor.restSince, who };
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
    routineTimer = window.setTimeout(rest, 60);
    const unlistenMood = listenPetMood(moodChanged);

    return () => {
      disposed = true;
      unlisten?.();
      unlistenMood();
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerleave", leave);
      window.clearTimeout(routineTimer);
      window.clearInterval(lookTimer);
      cursor = null;
      show(stop());
    };
  }, [active, laneRef, still, withDog, withCat]);

  return still ? stillFrame(withDog, withCat) : frame;
}

