import type { CSSProperties } from "react";
import { PIXEL_SIZE } from "./brain";
import type { ToyFrame } from "./floorBrain";
import { TOYS } from "./floorSprites";
import { pixelRects } from "./PixelArt";
import { spriteRuns } from "./sprite";

/**
 * A toy on the cat's floor: a mouse, a butterfly or a ball of yarn. The outer box moves it along
 * the floor, the next one lifts it away when it leaves, and the picture inside faces its way.
 */
export function FloorToy({ toy }: { toy: ToyFrame }) {
  const art = TOYS[toy.kind];
  const moving = toy.moveMs > 0;
  const frameMs = (moving ? art.moveMs : art.idleMs) ?? 0;
  const [first] = art.frames;
  const classes = [
    "floor-toy",
    `floor-toy--${toy.kind}`,
    moving ? "floor-toy--moving" : "",
    toy.facing < 0 ? "floor-toy--back" : "",
    toy.leaving ? "floor-toy--leaving" : "",
  ].filter(Boolean).join(" ");
  return (
    <div className={classes} style={{ translate: `${toy.x}px 0`, transitionDuration: `${toy.moveMs}ms`, "--floor-toy-move-ms": `${toy.moveMs}ms` } as CSSProperties}>
      <div className="floor-toy__lift">
        <div className="floor-toy__art" style={{ transform: `scaleX(${toy.facing})` }}>
          <svg width={first[0].length * PIXEL_SIZE} height={first.length * PIXEL_SIZE}
            viewBox={`0 0 ${first[0].length} ${first.length}`} shapeRendering="crispEdges">
            {/* Keyed by how fast it swaps, so a new pace starts on its first frame. */}
            <g key={frameMs} style={{ "--pixel-cat-frame-ms": `${frameMs}ms` } as CSSProperties}>
              {art.frames.map((rows, index) => (
                <g key={index} className={art.frames.length > 1 ? `pixel-cat__frame pixel-cat__frame--${index}` : undefined}>
                  {pixelRects(spriteRuns(rows))}
                </g>
              ))}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
