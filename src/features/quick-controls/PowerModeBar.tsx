import type { CSSProperties, ReactNode } from "react";
import type { PowerMode } from "./types.ts";
import "./PowerModeBar.css";

const MODES: readonly PowerMode[] = ["efficiency", "balanced", "performance"];

type PowerModeBarProps = {
  value: PowerMode | null;
  labels: Record<PowerMode, string>;
  ariaLabel: string;
  onChange: (mode: PowerMode) => void;
};

/** Windows' power mode as a segmented bar: a light pill slides under the chosen mode. */
export function PowerModeBar({ value, labels, ariaLabel, onChange }: PowerModeBarProps): ReactNode {
  const index = value === null ? -1 : MODES.indexOf(value);
  return (
    <div
      className={`power-mode-bar${index < 0 ? " power-mode-bar--none" : ""}`}
      style={{ "--power-mode-index": Math.max(index, 0), "--power-mode-count": MODES.length } as CSSProperties}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      <span className="power-mode-bar__thumb" aria-hidden="true" />
      {MODES.map((mode) => (
        <button
          key={mode}
          className="power-mode-bar__option"
          type="button"
          role="radio"
          aria-checked={mode === value}
          onClick={() => onChange(mode)}
        >
          {labels[mode]}
        </button>
      ))}
    </div>
  );
}
