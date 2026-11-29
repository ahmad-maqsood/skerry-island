import { useLayoutEffect, useRef, type RefObject } from "react";
import { clampLevel, glideLevel } from "./levelGlide";

/**
 * Glides a bar and its number to `target` on animation frames, writing straight to the two elements
 * so no frame re-renders React (the island is busy while it is expanded). The elements must not be
 * given the transform or text by React, or its renders would fight the glide. The first target is
 * drawn as it is, before the first paint; later ones are moved towards. With reduced motion every
 * target is drawn at once.
 */
export function useGlidingLevel(
  target: number,
  fill: RefObject<HTMLElement | null>,
  value: RefObject<HTMLElement | null>,
) {
  const shown = useRef<number | null>(null);
  useLayoutEffect(() => {
    const goal = clampLevel(target);
    const draw = (level: number) => {
      shown.current = level;
      if (fill.current) fill.current.style.transform = `scaleX(${level / 100})`;
      if (value.current) value.current.textContent = String(Math.round(level));
    };
    if (shown.current === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(goal);
      return;
    }
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const next = glideLevel(shown.current ?? goal, goal, now - last);
      last = now;
      draw(next);
      if (next !== goal) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [target, fill, value]);
}
