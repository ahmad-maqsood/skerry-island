import { PIXEL_SIZE } from "./brain";
import { spriteRuns, type PixelRun } from "./sprite";

/** The rects of pixel runs, one per run, coloured by the stylesheet through each run's kind. */
export const pixelRects = (runs: readonly PixelRun[]) => runs.map((run) => (
  <rect key={`${run.x}/${run.y}`} className={`pixel-cat__px--${run.kind}`} x={run.x} y={run.y} width={run.width} height={1} />
));

/** One picture drawn from its rows, at the cat's own pixel size. */
export function PixelArt({ rows, className }: { rows: readonly string[]; className?: string }) {
  return (
    <svg className={className} width={rows[0].length * PIXEL_SIZE} height={rows.length * PIXEL_SIZE}
      viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges">{pixelRects(spriteRuns(rows))}</svg>
  );
}
