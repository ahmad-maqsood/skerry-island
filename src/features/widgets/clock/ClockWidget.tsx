import { useEffect, type CSSProperties } from "react";
// The date and time's rounded face (OFL, licenses/Quicksand-OFL.txt), bundled so it works offline.
import "@fontsource/quicksand/latin-700.css";
import { useTranslation } from "../../../i18n";
import { resizeWidget } from "../api";
import { useWidgetInk } from "../useWidgetInk";
import { useWidgets } from "../useWidgets";
import { GLYPH_HEIGHT, layoutWord } from "./glyphs";
import { useClockLines } from "./useClockLines";
import { useClockColor } from "./useClockColor";
import { useClockSize } from "./useClockSize";
import { useInstalledWeekdayFont } from "./useInstalledWeekdayFont";
import { clockScale, clockWindowSize } from "./size";
import { customInk } from "./ink";
import "./ClockWidget.css";

/**
 * Pixels per grid unit of the weekday. The longest one (WEDNESDAY, 684 units wide with the gaps
 * between the letters) just fits the widget at this size, so every day's letters are the same height.
 */
const WEEKDAY_SCALE = 0.79;

/**
 * The desktop clock: the weekday in big open letters, the date and the time under it, in one
 * colour that follows what is behind it or that the user picked (Settings → Advanced → Widgets). The whole window is the drag handle, so everything
 * inside lets clicks through to it.
 */
export function ClockWidget() {
  const names = useTranslation().settings.widgets.clockNames;
  const lines = useClockLines(names);
  const locked = useWidgets().state?.locked ?? false;
  const { settings: colorSettings } = useClockColor();
  const isCustom = colorSettings.mode === "custom";
  const followed = useWidgetInk(!isCustom);
  const ink = isCustom ? customInk(colorSettings.color) : followed;
  const word = layoutWord(lines.weekday);
  const useAnurati = useInstalledWeekdayFont();
  const { width } = useClockSize();
  // The window follows the width chosen in Settings; the face inside is scaled to fill it.
  useEffect(() => {
    const size = clockWindowSize(width);
    void resizeWidget(size.width, size.height).catch((error: unknown) => console.warn("Could not resize the clock widget", error));
  }, [width]);
  const style = {
    "--widget-ink": ink.color,
    "--widget-shadow": ink.shadow,
    "--widget-edge": ink.edge,
    "--widget-scale": clockScale(width),
  } as CSSProperties;

  return (
    <div className={`widget-clock${isCustom ? " widget-clock--custom" : ""}${locked ? " widget-clock--locked" : ""}`} data-tauri-drag-region={locked ? undefined : true} style={style} role="img" aria-label={`${lines.weekday} ${lines.date} ${lines.time}`}>
      {useAnurati ? (
        // Spaced with real spaces, as the Mond skin does.
        <div className="widget-clock__weekday-font" aria-hidden="true">{[...lines.weekday].join(" ")}</div>
      ) : (
        <svg
          className="widget-clock__weekday"
          viewBox={`0 0 ${Math.max(word.width, 1)} ${GLYPH_HEIGHT}`}
          style={{ width: word.width * WEEKDAY_SCALE }}
          aria-hidden="true"
        >
          {word.glyphs.map((glyph, index) => (
            <path key={index} d={glyph.path} transform={`translate(${glyph.x} 0)`} />
          ))}
        </svg>
      )}
      <div className="widget-clock__date">{lines.date}</div>
      <div className="widget-clock__time">- {lines.time} -</div>
    </div>
  );
}
