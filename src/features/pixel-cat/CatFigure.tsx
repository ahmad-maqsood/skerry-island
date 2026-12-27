import type { CSSProperties } from "react";
import { CAT_WIDTH, PIXEL_SIZE, type CatFrame, type CatProp } from "./brain";
import { coatRows, type Coat } from "./coat";
import { DOG_POSES } from "./dogSprite";
import { PixelArt, pixelRects } from "./PixelArt";
import { usePixelCat } from "./usePixelCat";
import { POSES, PROPS, SPRITE_HEIGHT, SPRITE_WIDTH, poseArt, spriteRuns, type PoseArt } from "./sprite";
import "./PixelCat.css";

/** The size of the cat on screen; a lane sets these for the figure to fill. */
export const catSizeStyle = {
  "--pixel-cat-width": `${CAT_WIDTH}px`,
  "--pixel-cat-height": `${SPRITE_HEIGHT * PIXEL_SIZE}px`,
} as CSSProperties;

/** The class that shows a pose's picture in its turn: two swap, four play round. */
function frameClass(count: number, index: number) {
  if (count === 4) return `pixel-cat__gait pixel-cat__gait--${index}`;
  return count > 1 ? `pixel-cat__frame pixel-cat__frame--${index}` : undefined;
}

/** One pose drawn in its pet's coat, with its frames and blink. Also used by the pet's bed. */
export function PetSprite({ pose, poses }: { pose: string; poses: Readonly<Record<string, PoseArt>> }) {
  const art = poseArt(poses, pose);
  const coat: Coat = poses === DOG_POSES ? "dog" : "cat";
  const white = usePixelCat().settings.white ? " pixel-cat__sprite--white" : "";
  return (
    <svg className={`pixel-cat__sprite pixel-cat__sprite--${coat}${white}`} viewBox={`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`} shapeRendering="crispEdges">
      {/* Keyed by pose, so a new pose starts on its first frame. */}
      <g key={pose} style={{ "--pixel-cat-frame-ms": `${art.frameMs ?? 0}ms` } as CSSProperties}>
        {art.frames.map((rows, index) => (
          <g key={index} className={frameClass(art.frames.length, index)}>
            {pixelRects(spriteRuns(coatRows(rows, coat)))}
          </g>
        ))}
        {art.blink && <rect className="pixel-cat__px--fur pixel-cat__blink" x={art.blink.x} y={art.blink.y} width={1} height={1} />}
      </g>
    </svg>
  );
}

/** A small picture beside the cat, drawn at the cat's own pixel size. */
function Prop({ name, rows }: { name: string; rows: readonly string[] }) {
  return <PixelArt className={`pixel-cat__prop pixel-cat__${name}`} rows={rows} />;
}

/** The things drawn above the cat, outside its turn, so they are never mirrored. */
function Above({ prop }: { prop: CatProp }) {
  if (prop === "snores") return <div className="pixel-cat__above">{[0, 1].map((index) => <Prop key={index} name="snore" rows={PROPS.snore} />)}</div>;
  if (prop === "hearts") return <div className="pixel-cat__above">{[0, 1].map((index) => <Prop key={index} name="heart" rows={PROPS.heart} />)}</div>;
  if (prop === "notice") return <div className="pixel-cat__above"><Prop name="notice" rows={PROPS.notice} /></div>;
  if (prop === "question") return <div className="pixel-cat__above"><Prop name="question" rows={PROPS.question} /></div>;
  return null;
}

/**
 * The cat itself for one frame of its brain: where it is, which way it faces, its pose and the
 * small pictures around it. Shared by the collapsed bar's lane (PixelCat) and the open island's
 * floor (FloorCat), which each decide the frames and give the figure its room. The floor's dog is
 * drawn the same way from its own poses (`poses`, dogSprite.ts).
 */
export function CatFigure({ frame, poses = POSES }: { frame: CatFrame<string>; poses?: Readonly<Record<string, PoseArt>> }) {
  const { pose, x, moveMs, facing, prop } = frame;
  return (
    <div className="pixel-cat__walker" style={{ translate: `${x}px 0`, transitionDuration: `${moveMs}ms`, "--pixel-cat-move-ms": `${moveMs}ms` } as CSSProperties}>
      <div className={`pixel-cat__hop${pose === "leap" ? " pixel-cat__hop--leaping" : ""}`}>
        <div className="pixel-cat__turn" style={{ transform: `scaleX(${facing})` }}>
          <PetSprite pose={pose} poses={poses} />
          {/* Inside the turn: the yarn is always in front of the cat, the dust behind it. */}
          {prop === "yarn" && <Prop name="yarn" rows={PROPS.yarn} />}
          {prop === "ball" && <Prop name="ball" rows={PROPS.ball} />}
          {prop === "dust" && [0, 1].map((index) => <Prop key={index} name="dust" rows={PROPS.dust} />)}
          {prop === "bark" && [0, 1].map((index) => <Prop key={index} name="bark" rows={PROPS.bark} />)}
          {prop === "dirt" && [0, 1].map((index) => <Prop key={index} name="dirt" rows={PROPS.dirt} />)}
        </div>
      </div>
      <Above prop={prop} />
    </div>
  );
}
