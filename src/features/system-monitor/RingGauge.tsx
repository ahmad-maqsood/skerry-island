import type { ReactNode } from "react";

const RADIUS = 30;
const LENGTH = 2 * Math.PI * RADIUS;

/** A percentage as a ring around its number; it turns amber from 75% and red from 90%. */
export function RingGauge({ percent, label }: { percent: number; label: string }): ReactNode {
  const value = Math.min(100, Math.max(0, percent));
  const level = value >= 90 ? " system-ring--critical" : value >= 75 ? " system-ring--high" : "";
  return (
    <div className={`system-ring${level}`}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="system-ring__track" cx="36" cy="36" r={RADIUS} />
        <circle cx="36" cy="36" r={RADIUS} strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - value / 100)} />
      </svg>
      <span className="system-ring__label">{label}</span>
    </div>
  );
}
