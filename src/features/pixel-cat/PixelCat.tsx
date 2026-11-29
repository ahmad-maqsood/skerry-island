import { useRef, type CSSProperties } from "react";
import { CatFigure, catSizeStyle } from "./CatFigure";
import { PIXEL_CAT_LANE_WIDTH } from "./model";
import { useCatBrain } from "./useCatBrain";
import { usePixelCatStill } from "./usePixelCat";
import "./PixelCat.css";

const laneStyle = { "--pixel-cat-lane": `${PIXEL_CAT_LANE_WIDTH}px`, ...catSizeStyle } as CSSProperties;

/**
 * A small pixel cat on the collapsed island, in the place the clock would take. On its own it
 * walks, sits, washes, pounces on a ball of yarn, yawns, stretches, loafs, naps and dashes about
 * (brain.ts). With the cursor on the island it looks up, chases it along its lane, swats at it,
 * and purrs while the cursor rests on it. Decorative: it is hidden from assistive technology and
 * lets clicks through to the bar. `active` is false while the island is open or tucked, which
 * pauses it. (The open island has its own cat on its floor: FloorCat.)
 */
export function PixelCat({ active }: { active: boolean }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const still = usePixelCatStill();
  const frame = useCatBrain(laneRef, active, still);
  const className = ["pixel-cat", active ? "" : "pixel-cat--paused", still ? "pixel-cat--still" : ""].filter(Boolean).join(" ");
  return (
    <div ref={laneRef} className={className} style={laneStyle} data-pose={frame.pose} aria-hidden="true">
      <CatFigure frame={frame} />
    </div>
  );
}
