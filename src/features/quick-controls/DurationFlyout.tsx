import type { ReactNode } from "react";
import { Infinity as Endless, Timer } from "lucide-react";
import { useTranslation } from "../../i18n";
import { FlyoutFrame } from "./networks/FlyoutFrame.tsx";

/** The choices of the two tiles that can switch themselves off, in minutes. */
export const DURATIONS = { doNotDisturb: [25, 50, 60], keepAwake: [30, 60, 120] } as const;

export type TimedTileId = keyof typeof DURATIONS;

/** How long Do not disturb or Stay awake is to stay on. */
export function DurationFlyout({ title, minutes, onPick, onBack }: {
  title: string;
  minutes: readonly number[];
  /** `undefined` is "until I turn it off". */
  onPick: (minutes?: number) => void;
  onBack: () => void;
}): ReactNode {
  const text = useTranslation().controls.duration;
  return (
    <FlyoutFrame title={title} onBack={onBack}>
      <ul className="network-flyout__list">
        {[...minutes, undefined].map((value) => {
          const Icon = value === undefined ? Endless : Timer;
          return (
            <li key={value ?? "endless"} className="network-flyout__item">
              <div className="network-flyout__row">
                <button className="network-flyout__main" type="button" onClick={() => onPick(value)}>
                  <span className="network-flyout__glyph" aria-hidden="true"><Icon size={15} strokeWidth={2.2} /></span>
                  <span className="network-flyout__name">{value === undefined ? text.untilOff : text.length(value)}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </FlyoutFrame>
  );
}
