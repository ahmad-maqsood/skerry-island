import { useRef, type CSSProperties } from "react";
import { CatFigure, catSizeStyle } from "./CatFigure";
import { DOG_POSES } from "./dogSprite";
import { PIXEL_CAT_LANE_WIDTH } from "./model";
import { POSES } from "./sprite";
import { useCatBrain } from "./useCatBrain";
import { usePixelCat, usePixelCatStill } from "./usePixelCat";
import "./PixelCat.css";

const laneStyle = { "--pixel-cat-lane": `${PIXEL_CAT_LANE_WIDTH}px`, ...catSizeStyle } as CSSProperties;

function PetLane({ active, dog }: { active: boolean; dog: boolean }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const still = usePixelCatStill();
  const frame = useCatBrain(laneRef, active, still, dog ? "dog" : "cat");
  const className = ["pixel-cat", dog ? "pixel-cat--dog" : "", active ? "" : "pixel-cat--paused", still ? "pixel-cat--still" : ""].filter(Boolean).join(" ");
  return (
    <div ref={laneRef} className={className} style={laneStyle} data-pose={frame.pose} aria-hidden="true">
      <CatFigure frame={frame} poses={dog ? DOG_POSES : POSES} />
    </div>
  );
}

/**
 * A small pixel cat on the collapsed island, in the place the clock would take. With the bar's dog
 * switched on instead (`barDog`, never together with the cat) the same lane holds the dog, which
 * has a day of its own on the lane (barDog.ts) and answers the cursor in the same way. On its own it
 * walks, sits, washes, pounces on a ball of yarn, yawns, stretches, loafs, naps and dashes about
 * (brain.ts). With the cursor on the island it looks up, chases it along its lane, swats at it,
 * and purrs while the cursor rests on it. Decorative: it is hidden from assistive technology and
 * lets clicks through to the bar. `active` is false while the island is open or tucked, which
 * pauses it. (The open island has its own cat on its floor: FloorCat.)
 *
 * The lane is keyed by the pet: switching the cat for the dog starts a fresh lane, so the brain
 * never carries the cat's pose and routine step over to the dog (or the dog's to the cat).
 */
export function PixelCat({ active }: { active: boolean }) {
  const dog = usePixelCat().settings.barDog;
  return <PetLane key={dog ? "dog" : "cat"} active={active} dog={dog} />;
}
