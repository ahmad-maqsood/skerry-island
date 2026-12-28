import { useEffect, useRef, useState } from "react";
import { onBrightnessChanged, onDeviceWatchLost, onVolumeChanged, watchDeviceLevels, type DeviceWatch } from "../../features/device-status/api";
import { LEVEL_ACTIVE_MS, levelChange, levelPollDelay } from "../../features/device-status/levelPopup";
import type { PreviewKind } from "../../features/messages/messagePreview";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";
import { getBrightness, getSystemVolume } from "../../features/quick-controls/api";
import { brightnessToPercent, volumeToPercent } from "../../features/quick-controls/quickControls";
import type { Translations } from "../../i18n/types";

/**
 * The idle pace of the two readings when Windows cannot report changes (the fallback). Once a level
 * moves it is read far more often (levelPollDelay), and the bar glides between readings (useGlidingLevel).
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
const listenVolume = (handle: (percent: number) => void) => onVolumeChanged((level) => handle(volumeToPercent(level)));
const listenBrightness = (handle: (percent: number) => void) =>
  onBrightnessChanged((percent) => {
    const shown = brightnessToPercent(percent);
    if (shown !== null) handle(shown);
  });

/** Which levels Windows reports; null until it is known, so neither way of reading starts early. */
function useDeviceWatch(wanted: boolean) {
  const [watch, setWatch] = useState<DeviceWatch | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    const lost = new Set<keyof DeviceWatch>();
    const unlisten = onDeviceWatchLost((source) => {
      lost.add(source);
      setWatch((current) => current && { ...current, [source]: false });
    });
    unlisten
      .then(() => watchDeviceLevels())
      .then((status) => {
        if (cancelled) return;
        setWatch({ volume: status?.volume === true && !lost.has("volume"), brightness: status?.brightness === true && !lost.has("brightness") });
      })
      // Not running in the desktop app, or the listeners could not start: poll.
      .catch(() => {
        if (!cancelled) setWatch({ volume: false, brightness: false });
      });
    return () => {
      cancelled = true;
      void unlisten.then((stop) => stop()).catch(() => {});
    };
  }, [wanted]);
  return watch;
}

/**
 * Pop-ups for the system volume and the built-in display's brightness changing, drawn as a bar.
 * `active` is whether a pop-up could show now (the island is collapsed): listening stops otherwise,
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
  const watch = useDeviceWatch(volume || brightness);
  const known = watch !== null;
  useLevelPopup({ kind: "volume", enabled: volume && active && known, watched: watch?.volume === true, read: readVolume, listen: listenVolume, intervalMs: VOLUME_POLL_MS, minStep: 1, name: copy.volumeName, showPreview });
  useLevelPopup({ kind: "brightness", enabled: brightness && active && known, watched: watch?.brightness === true, read: readBrightness, listen: listenBrightness, intervalMs: BRIGHTNESS_POLL_MS, minStep: BRIGHTNESS_MIN_STEP, name: copy.brightnessName, showPreview });
}

function useLevelPopup({ kind, enabled, watched, read, listen, intervalMs, minStep, name, showPreview }: {
  kind: LevelKind;
  enabled: boolean;
  watched: boolean;
  read: () => Promise<number | null>;
  listen: (handle: (percent: number) => void) => Promise<() => void>;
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
    const announce = (level: number) => {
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
    };
    const retry = () => {
      // Not running in the desktop app, or the level could not be read: try again next time.
    };

    if (watched) {
      const unlisten = listen((level) => {
        if (!cancelled) announce(level);
      });
      // The baseline is read once, after listening began, so no change falls in between.
      unlisten
        .then(read)
        .then((level) => {
          if (!cancelled && level !== null && previous === undefined) previous = level;
        })
        .catch(retry);
      return () => {
        cancelled = true;
        void unlisten.then((stop) => stop()).catch(retry);
      };
    }

    const check = () => {
      read()
        .then((level) => {
          if (cancelled) return;
          if (level === null) unsupported = true;
          else announce(level);
        })
        .catch(retry)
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
  }, [enabled, watched, intervalMs, kind, listen, minStep, read, showPreview]);
}
