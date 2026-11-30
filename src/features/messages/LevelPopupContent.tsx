import { useRef } from "react";
import { Sun, Volume1, Volume2, VolumeX, type LucideIcon } from "lucide-react";
import { clampLevel } from "./levelGlide";
import type { MessagePreview } from "./messagePreview";
import { useGlidingLevel } from "./useGlidingLevel";
import "./LevelPopupContent.css";

/** The speaker thins out with the level and goes silent at 0; brightness is always the sun. */
function levelIcon(kind: MessagePreview["kind"], level: number): LucideIcon {
  if (kind === "brightness") return Sun;
  if (level <= 0) return VolumeX;
  return level < 50 ? Volume1 : Volume2;
}

/**
 * The collapsed island's volume or brightness pop-up: an icon tile, a bar and the number. The bar is
 * decoration (the pop-up's own label already reads "Volume · 45%"). It glides to each new level on
 * animation frames (useGlidingLevel), so holding a volume key moves it continuously instead of
 * replaying the pop-up or stepping at the polling rate.
 */
export function LevelPopupContent({ preview }: { preview: MessagePreview }) {
  const level = Math.round(clampLevel(preview.level));
  const Icon = levelIcon(preview.kind, level);
  const fill = useRef<HTMLSpanElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  useGlidingLevel(level, preview.levelFrom, fill, value);
  return (
    <>
      <span className="island-level__icon" data-kind={preview.kind} aria-hidden="true">
        <Icon size={15} strokeWidth={2.2} />
      </span>
      <span className="island-level__track" aria-hidden="true">
        <span ref={fill} className="island-level__fill" data-kind={preview.kind} />
      </span>
      <span ref={value} className="island-level__value" aria-hidden="true" />
    </>
  );
}
