import { useEffect, useRef } from "react";
import { LEVEL_ACTIVE_MS, levelChange, levelPollDelay } from "../../features/device-status/levelPopup";
import type { PreviewKind } from "../../features/messages/messagePreview";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";
import { getBrightness, getSystemVolume } from "../../features/quick-controls/api";
import { brightnessToPercent, volumeToPercent } from "../../features/quick-controls/quickControls";
import type { Translations } from "../../i18n/types";

/**
 * The idle pace of the two readings, which sets how soon a pop-up appears. Once a level moves it is
 * read far more often (levelPollDelay), and the bar glides between readings (useGlidingLevel).
 */
const VOLUME_POLL_MS = 150;
/** The brightness read is a quick query on an open WMI connection; a little slower than the volume. */
const BRIGHTNESS_POLL_MS = 200;
/** Adaptive brightness nudges the panel by a point or two; only a real step is announced. */
const BRIGHTNESS_MIN_STEP = 2;

type ShowPreview = SystemNotificationsController["showPreview"];
type LevelKind = Extract<PreviewKind, "volume" | "brightness">;

const readVolume = () => getSystemVolume().then(volumeToPercent);
const readBrightness = () => getBrightness().then(brightnessToPercent);

/**
 * Pop-ups for the system volume and the built-in display's brightness changing, drawn as a bar.
 * `active` is whether a pop-up could show now (the island is collapsed): polling stops otherwise,
 * and the first reading after it resumes only sets the baseline, so a change made from the System
 * page's sliders is not announced when the island closes.
 */
export function useLevelPopups({ volume, brightness, active, showPreview, copy }: {
  volume: boolean;
  brightness: boolean;
  active: boolean;
  showPreview: ShowPreview;
  copy: Translations["messages"];
}) {
  useLevelPopup({ kind: "volume", enabled: volume && active, read: readVolume, intervalMs: VOLUME_POLL_MS, minStep: 1, name: copy.volumeName, showPreview });
  useLevelPopup({ kind: "brightness", enabled: brightness && active, read: readBrightness, intervalMs: BRIGHTNESS_POLL_MS, minStep: BRIGHTNESS_MIN_STEP, name: copy.brightnessName, showPreview });
}

function useLevelPopup({ kind, enabled, read, intervalMs, minStep, name, showPreview }: {
  kind: LevelKind;
  enabled: boolean;
  read: () => Promise<number | null>;
  intervalMs: number;
  minStep: number;
  name: string;
  showPreview: ShowPreview;
}) {
  const nameRef = useRef(name);
  useEffect(() => {
    nameRef.current = name;
  });
  useEffect(() => {
    if (!enabled) return;
    // The level at the last reading; undefined until the first one.
    let previous: number | undefined;
    let cancelled = false;
    let timer: number | undefined;
    let changedAt = Number.NEGATIVE_INFINITY;
    // A display with no brightness (a desktop PC, an external monitor) answers null: stop asking.
    let unsupported = false;
    const check = () => {
      read()
        .then((level) => {
          if (cancelled) return;
          if (level === null) {
            unsupported = true;
            return;
          }
          // The larger first step keeps adaptive brightness quiet; once moving, every point counts.
          const before = previous;
          const moving = performance.now() - changedAt < LEVEL_ACTIVE_MS;
          const shown = levelChange(before, level, moving ? 1 : minStep);
          previous = level;
          if (shown === null) return;
          changedAt = performance.now();
          // One id per kind: the bar of a pop-up that is still showing moves instead of sliding in again.
          showPreview({
            id: `level-${kind}`,
            appId: kind,
            appDisplayName: nameRef.current,
            title: "",
            body: `${shown}%`,
            timestamp: Date.now(),
            kind,
            level: shown,
            levelFrom: before,
          });
        })
        .catch(() => {
          // Not running in the desktop app, or the level could not be read: try again next time.
        })
        .finally(() => {
          // One read at a time: the next is timed from the end of this one.
          if (!cancelled && !unsupported) timer = window.setTimeout(check, levelPollDelay(performance.now() - changedAt, intervalMs));
        });
    };
    check();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, intervalMs, kind, minStep, read, showPreview]);
}
