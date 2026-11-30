import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { clampLevel, glideLevel, type LevelMotion } from "./levelGlide";

/**
 * Glides a bar and its number to `target` on animation frames, writing straight to the two elements
 * so no frame re-renders React (the island is busy while it is expanded). The elements must not be
 * given the transform or text by React, or its renders would fight the glide. The bar starts at
 * `from` (the level before the change), or at the target without one. One loop runs until the bar
 * lands: a new target only redirects it, so no frame is lost between readings. With reduced motion
 * every target is drawn at once.
 */
export function useGlidingLevel(
  target: number,
  from: number | undefined,
  fill: RefObject<HTMLElement | null>,
  value: RefObject<HTMLElement | null>,
) {
  const motion = useRef<LevelMotion | null>(null);
  const goal = useRef(clampLevel(target));
  const frame = useRef(0);

  useLayoutEffect(() => {
    goal.current = clampLevel(target);
    const draw = (next: LevelMotion) => {
      motion.current = next;
      if (fill.current) fill.current.style.transform = `scaleX(${next.level / 100})`;
      if (value.current) value.current.textContent = String(Math.round(next.level));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.cancelAnimationFrame(frame.current);
      frame.current = 0;
      draw({ level: goal.current, velocity: 0 });
      return;
    }
    if (motion.current === null) draw({ level: from === undefined ? goal.current : clampLevel(from), velocity: 0 });
    if (frame.current !== 0 || motion.current?.level === goal.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const next = glideLevel(motion.current ?? { level: goal.current, velocity: 0 }, goal.current, Math.max(0, now - last));
      last = Math.max(last, now);
      draw(next);
      frame.current = next.level === goal.current && next.velocity === 0 ? 0 : window.requestAnimationFrame(step);
    };
    frame.current = window.requestAnimationFrame(step);
  }, [target, from, fill, value]);

  useEffect(() => () => {
    window.cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);
}
