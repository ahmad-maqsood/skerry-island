import { useRef, type CSSProperties, type ReactNode } from "react";
import { CatFigure, catSizeStyle } from "./CatFigure";
import { DOG_POSES } from "./dogSprite";
import { FloorFx } from "./FloorFx";
import { FloorHome } from "./FloorHome";
import { FloorToy } from "./FloorToy";
import type { Pet, PetFrame } from "./petTypes";
import { usePixelCat, usePixelCatStill } from "./usePixelCat";
import { useFloorPets } from "./useFloorPets";
import "./FloorCat.css";

/** One pet's box on the floor: it hides while the pet is in its house or in the dust cloud. */
function FloorPet({ pet, frame, children }: { pet: Pet; frame: PetFrame<string>; children: ReactNode }) {
  const className = ["floor-pet", `floor-pet--${pet}`, frame.presence === "out" ? "" : "floor-pet--away"].filter(Boolean).join(" ");
  const style = { "--floor-cat-arc": `${frame.arc}px`, "--floor-cat-arc-ms": `${frame.moveMs}ms` } as CSSProperties;
  return <div className={className} style={style}>{children}</div>;
}

/**
 * The pets on the floor of the open island: the strip under the page, the full width of the island.
 * The shell mounts one for every tab, so switching tabs never restarts it. The cat strolls, washes,
 * pounces in high arcs, dashes from end to end, rolls over, naps and plays with a butterfly, a mouse
 * and a ball of yarn (floorBrain.ts). With `withDog` it has a house each end and a dog that has a day
 * of its own while the cat is in its house, and plays, squabbles and naps with the cat when both are
 * out (petScenes.ts). With the cursor down on the floor the one called (or both) chase, swat and are
 * petted like the bar's cat. Decorative: hidden from assistive technology and lets every click through
 * to the page. With `withCat` off the dog has the floor and its house to itself. `active` is false
 * while the island is collapsed or tucked, which pauses it. While held still (usePixelCatStill) the
 * pet out on the floor sits in the middle.
 */
export function FloorCat({ active, withDog = false, withCat = true }: { active: boolean; withDog?: boolean; withCat?: boolean }) {
  const laneRef = useRef<HTMLDivElement>(null);
  const still = usePixelCatStill();
  const { call } = usePixelCat().settings;
  const frame = useFloorPets(laneRef, active, still, withDog, call, withCat);
  const className = ["floor-cat", active ? "" : "floor-cat--paused", still ? "floor-cat--still" : "", withDog ? "floor-cat--homes" : "", withCat ? "" : "floor-cat--dog-only"].filter(Boolean).join(" ");
  return (
    <div ref={laneRef} className={className} style={catSizeStyle} data-pose={(withCat ? frame.cat : frame.dog).pose} aria-hidden="true">
      {withDog && withCat && <FloorHome pet="cat" frame={frame.cat} />}
      {withDog && <FloorHome pet="dog" frame={frame.dog} />}
      {withCat && <FloorPet pet="cat" frame={frame.cat}><CatFigure frame={frame.cat} /></FloorPet>}
      {withDog && <FloorPet pet="dog" frame={frame.dog}><CatFigure frame={frame.dog} poses={DOG_POSES} /></FloorPet>}
      {frame.toy && <FloorToy toy={frame.toy} />}
      {frame.fx && <FloorFx fx={frame.fx} />}
    </div>
  );
}
