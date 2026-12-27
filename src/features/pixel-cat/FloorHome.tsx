import type { CSSProperties } from "react";
import { PetSprite } from "./CatFigure";
import { DOG_POSES } from "./dogSprite";
import { PixelArt } from "./PixelArt";
import type { HomeMood, Pet, PetFrame } from "./petTypes";
import { POSES, PROPS } from "./sprite";
import "./FloorHome.css";

/** How the pet lies on its bed: curled up asleep, head up to peek, or sitting up wide awake. */
const BED_POSES: Record<Pet, Record<HomeMood, string>> = {
  cat: { sleep: "sleep", peek: "loaf", alert: "alert" },
  dog: { sleep: "sleep", peek: "down", alert: "alert" },
};

/**
 * A pet's bed at one end of the open island's floor (the cat's on the left, the dog's on the right):
 * a flat cushion in the island's own text colour, so it suits every theme. With the pet at home it
 * lies on it: asleep (snores), head up when the other pet does something, or sitting up with a "!".
 */
export function FloorHome({ pet, frame }: { pet: Pet; frame: PetFrame<string> }) {
  const inside = frame.presence === "home";
  return (
    <div className={`floor-home floor-home--${pet}`}>
      <div className="floor-home__bed" />
      {inside && (
        <div className="floor-home__pet" style={{ "--pixel-cat-move-ms": "0ms" } as CSSProperties}>
          <PetSprite pose={BED_POSES[pet][frame.mood]} poses={pet === "dog" ? DOG_POSES : POSES} />
        </div>
      )}
      {inside && frame.mood === "sleep" && (
        <div className="floor-home__above">
          {[0, 1].map((index) => <PixelArt key={index} className="pixel-cat__prop pixel-cat__snore" rows={PROPS.snore} />)}
        </div>
      )}
      {inside && frame.mood === "alert" && (
        <div className="floor-home__above"><PixelArt className="pixel-cat__prop pixel-cat__notice" rows={PROPS.notice} /></div>
      )}
    </div>
  );
}
