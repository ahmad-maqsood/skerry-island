import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import "./LevelSlider.css";

type LevelSliderProps = {
  icon: LucideIcon;
  label: string;
  value: number;
  /** The lowest value the slider reaches (brightness never goes fully dark). */
  min?: number;
  /** Which colour the fill takes: the volume is white, the brightness warm. */
  tone: "volume" | "brightness";
  onChange: (value: number) => void;
};

const KEY_STEP = 1;
const PAGE_STEP = 10;

/** The slider's lower and upper ends as a 0 to 1 position, which the range starting at `min` makes different from the value alone. */
function ratioOf(value: number, min: number): number {
  return Math.min(1, Math.max(0, (value - min) / (100 - min)));
}

/** The icon at the left end and the percentage at the right; drawn twice (light on the track, dark on the fill) so it stays readable at any level. */
function Face({ icon: Icon, value }: { icon: LucideIcon; value: number }): ReactNode {
  return (
    <>
      <span className="level-slider__icon">
        <Icon size={16} strokeWidth={2} />
      </span>
      <span className="level-slider__value">{value}%</span>
    </>
  );
}

/**
 * A slim rounded slider like the one in iOS's control centre: drag or click anywhere on it, or use the
 * arrow keys. The fill grows from the left with a flat edge, and a copy of the icon and the
 * number in a darker colour is revealed with it, so they change colour exactly where the fill passes.
 */
export function LevelSlider({ icon, label, value, min = 0, tone, onChange }: LevelSliderProps): ReactNode {
  const track = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const ratio = ratioOf(value, min);

  const valueAt = (clientX: number): number => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return value;
    const fromLeft = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(min + fromLeft * (100 - min));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    onChange(valueAt(event.clientX));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) onChange(valueAt(event.clientX));
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragging(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowUp: KEY_STEP, ArrowRight: KEY_STEP, ArrowDown: -KEY_STEP, ArrowLeft: -KEY_STEP, PageUp: PAGE_STEP, PageDown: -PAGE_STEP,
    };
    let next: number | undefined;
    if (event.key in steps) next = value + steps[event.key];
    else if (event.key === "Home") next = min;
    else if (event.key === "End") next = 100;
    if (next === undefined) return;
    event.preventDefault();
    onChange(Math.min(100, Math.max(min, next)));
  };

  return (
    <div
      ref={track}
      className={`level-slider level-slider--${tone}${dragging ? " level-slider--dragging" : ""}`}
      style={{ "--level-ratio": ratio } as CSSProperties}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={min}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value}%`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <div className="level-slider__layer level-slider__layer--track" aria-hidden="true">
        <Face icon={icon} value={value} />
      </div>
      <div className="level-slider__layer level-slider__layer--fill" aria-hidden="true">
        <Face icon={icon} value={value} />
      </div>
    </div>
  );
}
