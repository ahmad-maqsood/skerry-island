import { PixelArt } from "./PixelArt";
import { CAT_HOUSE, DOG_HOUSE, PEEK_EYES } from "./houseSprites";
import type { Pet, PetFrame } from "./petTypes";
import { PROPS } from "./sprite";
import "./FloorHome.css";

/**
 * A pet's house at one end of the open island's floor (the cat's on the left, the dog's on the right).
 * With the pet inside it shows what it does in there: it sleeps (snores), peeks out with its eyes
 * in the doorway when the other pet does something, or sits up wide awake with a "!".
 */
export function FloorHome({ pet, frame }: { pet: Pet; frame: PetFrame<string> }) {
  const inside = frame.presence === "home";
  const awake = inside && frame.mood !== "sleep";
  return (
    <div className={`floor-home floor-home--${pet}`}>
      <PixelArt className="floor-home__house" rows={pet === "cat" ? CAT_HOUSE : DOG_HOUSE} />
      {awake && <PixelArt key={frame.mood} className={`floor-home__eyes floor-home__eyes--${frame.mood}`} rows={PEEK_EYES} />}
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
