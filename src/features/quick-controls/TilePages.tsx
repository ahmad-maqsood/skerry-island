import { useRef, type ReactNode, type WheelEvent } from "react";
import { useTranslation } from "../../i18n";
import { tilePages, type TileId } from "./controlsLayout.ts";
import "./TilePages.css";

/** One wheel notch turns one page; a touchpad's many small steps add up to it. */
const WHEEL_STEP = 40;
/** Time between two turns, so one swipe does not run through every page. */
const WHEEL_PAUSE_MS = 280;

/**
 * The tile grid, nine to a page like Windows' quick settings: the wheel or the dots beside it turn
 * the page. The pages share one cell, so the grid (and the island) keeps its height on every page.
 */
export function TilePages({ tiles, page, onPageChange, renderTile }: {
  tiles: readonly TileId[];
  page: number;
  onPageChange: (page: number) => void;
  renderTile: (id: TileId) => ReactNode;
}): ReactNode {
  const t = useTranslation().controls;
  const pages = tilePages(tiles);
  // Tiles can be removed while a later page is open.
  const current = Math.min(page, pages.length - 1);
  const paged = pages.length > 1;
  const wheel = useRef({ travelled: 0, turnedAt: 0 });

  const turn = (event: WheelEvent) => {
    // Ctrl + wheel switches the island's tabs (useCtrlWheelPages).
    if (!paged || event.ctrlKey || event.timeStamp - wheel.current.turnedAt < WHEEL_PAUSE_MS) return;
    wheel.current.travelled += event.deltaY;
    if (Math.abs(wheel.current.travelled) < WHEEL_STEP) return;
    const next = Math.max(0, Math.min(pages.length - 1, current + Math.sign(wheel.current.travelled)));
    wheel.current = { travelled: 0, turnedAt: event.timeStamp };
    if (next !== current) onPageChange(next);
  };

  return (
    <div className={`controls-pages${paged ? " controls-pages--paged" : ""}`} onWheel={turn}>
      <div className="controls-pages__stack">
        {pages.map((ids, index) => (
          <div key={index} className={`controls-panel__tiles${index === current ? "" : " controls-panel__tiles--away"}`}>
            {ids.map(renderTile)}
          </div>
        ))}
      </div>
      {paged && (
        <div className="controls-pages__dots">
          {pages.map((_, index) => (
            <button
              key={index}
              className="controls-pages__dot"
              type="button"
              aria-label={t.tilePage(index + 1, pages.length)}
              aria-current={index === current ? "page" : undefined}
              onClick={() => onPageChange(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
