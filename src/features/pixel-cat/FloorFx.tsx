import type { CSSProperties } from "react";
import { PIXEL_SIZE } from "./brain";
import { BRAWL, BRAWL_COLUMNS } from "./houseSprites";
import { pixelRects } from "./PixelArt";
import type { FxFrame } from "./petTypes";
import { spriteRuns } from "./sprite";

/** The dust cloud of a fight, drawn in two frames that swap and shaking as it goes. Centred on `fx.x`. */
export function FloorFx({ fx }: { fx: FxFrame }) {
  const width = BRAWL_COLUMNS * PIXEL_SIZE;
  return (
    <div className="floor-fx" style={{ translate: `${fx.x - width / 2}px 0` }}>
      <svg className="floor-fx__cloud" width={width} height={BRAWL[0].length * PIXEL_SIZE}
        viewBox={`0 0 ${BRAWL_COLUMNS} ${BRAWL[0].length}`} shapeRendering="crispEdges">
        <g style={{ "--pixel-cat-frame-ms": "220ms" } as CSSProperties}>
          {BRAWL.map((rows, index) => (
            <g key={index} className={`pixel-cat__frame pixel-cat__frame--${index}`}>{pixelRects(spriteRuns(rows))}</g>
          ))}
        </g>
      </svg>
    </div>
  );
}
