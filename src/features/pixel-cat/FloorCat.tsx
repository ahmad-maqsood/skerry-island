import { useRef, useState, type CSSProperties } from "react";
import { CatFigure, catSizeStyle } from "./CatFigure";
import { FloorToy } from "./FloorToy";
import { prefersReducedMotion } from "./useCatBrain";
import { useFloorCat } from "./useFloorCat";
import "./FloorCat.css";

/**
 * The pixel cat on the floor of the open island: the strip under the page, the full width of the
 * island. The shell mounts one for every tab, so switching tabs never restarts it. On its own it
 * strolls, washes, pounces in high arcs, dashes from end to end, rolls over, naps and plays with
 * a butterfly, a mouse and a ball of yarn (floorBrain.ts); with the cursor down on the floor it
 * chases, swats and is petted like the bar's cat. Decorative: hidden from assistive technology
 * and lets every click through to the page. `active` is false while the island is collapsed or
 * tucked, which pauses it. With reduced motion it sits still in the middle.
 */
export function FloorCat({ active }: { active: boolean }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const [still] = useState(prefersReducedMotion);
  const frame = useFloorCat(laneRef, active);
  const style = { ...catSizeStyle, "--floor-cat-arc": `${frame.arc}px`, "--floor-cat-arc-ms": `${frame.moveMs}ms` } as CSSProperties;
  const className = ["floor-cat", active ? "" : "floor-cat--paused", still ? "floor-cat--still" : ""].filter(Boolean).join(" ");
  return (
    <div ref={laneRef} className={className} style={style} data-pose={frame.pose} aria-hidden="true">
      <CatFigure frame={frame} />
      {frame.toy && <FloorToy toy={frame.toy} />}
    </div>
  );
}
