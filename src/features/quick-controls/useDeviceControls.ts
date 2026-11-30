import { useCallback, useEffect, useRef, useState } from "react";
import {
  getBatterySaver,
  getBatteryStatus,
  getHotspotState,
  getNightLight,
  getPowerMode,
  getRadioStates,
  getSystemMute,
  openWindowsSettings,
  setBatterySaver,
  setHotspotState,
  setNightLight,
  setPowerMode,
  setRadioState,
  setSystemMute,
} from "./api.ts";
import type { BatterySaverState, BatteryStatus, PowerMode, RadioStates, RadioToggle, WindowsSettingsPage } from "./types.ts";

/** How often the switches are read again while the page is open, so a change made in Windows shows. */
const POLL_MS = 2500;
/** How long an error stays on the page. */
const ERROR_MS = 5000;

/** What a read has found; `undefined` is "not read yet", `null` is "this PC has none". */
type Reading<T> = T | null | undefined;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The switches of the Controls page besides the two sliders: the Wi-Fi and Bluetooth radios, the hotspot, the mute,
 * the power mode and the battery. They are read when the page opens and every few seconds after; a
 * change shows at once and is put back, with the reason, if Windows refuses it. A switch being
 * changed is not overwritten by a read that started before the change.
 */
export function useDeviceControls() {
  const [radios, setRadios] = useState<Reading<RadioStates>>(undefined);
  const [hotspot, setHotspot] = useState<Reading<boolean>>(undefined);
  const [nightLight, setNightLightState] = useState<Reading<boolean>>(undefined);
  const [muted, setMuted] = useState<Reading<boolean>>(undefined);
  const [powerMode, setPowerModeState] = useState<Reading<PowerMode>>(undefined);
  const [battery, setBattery] = useState<Reading<BatteryStatus>>(undefined);
  const [saver, setSaver] = useState<Reading<BatterySaverState>>(undefined);
  const [error, setError] = useState<string | null>(null);
  // The switches with a change on its way: a read must not put the old value back over them.
  const changing = useRef(new Set<string>());

  const fail = useCallback((reason: unknown) => setError(messageOf(reason)), []);
  useEffect(() => {
    if (error === null) return;
    const timer = window.setTimeout(() => setError(null), ERROR_MS);
    return () => window.clearTimeout(timer);
  }, [error]);

  const refresh = useCallback((isCancelled: () => boolean = () => false) => {
    // A read that fails keeps what is shown (not running in the desktop app, or the device is busy).
    const read = <T>(key: string, load: () => Promise<T>, apply: (value: T) => void) =>
      load()
        .then((value) => {
          if (!isCancelled() && !changing.current.has(key)) apply(value);
        })
        .catch(() => {});
    void read("radios", getRadioStates, setRadios);
    void read("hotspot", getHotspotState, setHotspot);
    void read("nightLight", getNightLight, setNightLightState);
    void read("mute", getSystemMute, setMuted);
    void read("powerMode", getPowerMode, setPowerModeState);
    void read("battery", getBatteryStatus, setBattery);
    void read("saver", getBatterySaver, setSaver);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;
    refresh(isCancelled);
    const timer = window.setInterval(() => refresh(isCancelled), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [refresh]);

  /** Applies `next` at once, sends it, and on a refusal puts `previous` back and says why. */
  const change = useCallback(
    <T>(key: string, previous: T, next: T, show: (value: T) => void, send: () => Promise<unknown>) => {
      changing.current.add(key);
      show(next);
      send()
        .catch((reason) => {
          show(previous);
          fail(reason);
        })
        .finally(() => {
          changing.current.delete(key);
          refresh();
        });
    },
    [fail, refresh],
  );

  const toggleRadio = useCallback(
    (kind: RadioToggle) => {
      const current = radios?.[kind];
      if (!radios || current === null || current === undefined) return;
      change("radios", radios, { ...radios, [kind]: !current }, setRadios, () => setRadioState(kind, !current));
    },
    [change, radios],
  );

  const toggleHotspot = useCallback(() => {
    if (typeof hotspot !== "boolean") return;
    change("hotspot", hotspot, !hotspot, setHotspot, () => setHotspotState(!hotspot));
  }, [change, hotspot]);

  const toggleBatterySaver = useCallback(() => {
    if (!saver?.canSwitch) return;
    change("saver", saver, { ...saver, on: !saver.on }, setSaver, () => setBatterySaver(!saver.on));
  }, [change, saver]);

  const toggleNightLight = useCallback(() => {
    if (typeof nightLight !== "boolean") return;
    change("nightLight", nightLight, !nightLight, setNightLightState, () => setNightLight(!nightLight));
  }, [change, nightLight]);

  const toggleMute = useCallback(() => {
    if (typeof muted !== "boolean") return;
    change("mute", muted, !muted, setMuted, () => setSystemMute(!muted));
  }, [change, muted]);

  const choosePowerMode = useCallback(
    (mode: PowerMode) => {
      if (!powerMode || mode === powerMode) return;
      change("powerMode", powerMode, mode, setPowerModeState, () => setPowerMode(mode));
    },
    [change, powerMode],
  );

  const openSettings = useCallback((page: WindowsSettingsPage) => void openWindowsSettings(page).catch(fail), [fail]);

  return { radios, hotspot, nightLight, muted, powerMode, battery, saver, error, toggleRadio, toggleHotspot, toggleBatterySaver, toggleNightLight, toggleMute, choosePowerMode, openSettings };
}
