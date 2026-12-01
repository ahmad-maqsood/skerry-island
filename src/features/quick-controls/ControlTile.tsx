import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import "./ControlTile.css";

type ControlTileProps = {
  icon: LucideIcon;
  title: string;
  /** The line under the title: the state ("On", "Muted") or what pressing does. */
  detail: string;
  /** Which colour the tile takes while it is on. */
  tone: "blue" | "purple" | "amber" | "green" | "neutral";
  on: boolean;
  /** Without a handler the tile only shows something (the battery). */
  onPress?: () => void;
  /** For a tile that switches something: its state is announced as pressed or not. */
  toggles?: boolean;
  /** A switch that cannot be set right now: shown faded. */
  unavailableNow?: boolean;
};

/** One tile of the Controls grid: a round icon, the name and its state. It lights up in its colour while on. */
export function ControlTile({ icon: Icon, title, detail, tone, on, onPress, toggles = true, unavailableNow = false }: ControlTileProps): ReactNode {
  const body = (
    <>
      <span className="control-tile__icon" aria-hidden="true">
        <Icon size={17} strokeWidth={2} />
      </span>
      <span className="control-tile__text">
        <span className="control-tile__title">{title}</span>
        <span className="control-tile__detail">{detail}</span>
      </span>
    </>
  );
  const className = `control-tile control-tile--${tone}${on ? " control-tile--on" : ""}${unavailableNow ? " control-tile--waiting" : ""}`;
  if (!onPress) return <div className={className}>{body}</div>;
  return (
    <button
      className={className}
      type="button"
      aria-pressed={toggles ? on : undefined}
      aria-label={`${title}, ${detail}`}
      onClick={onPress}
    >
      {body}
    </button>
  );
}
