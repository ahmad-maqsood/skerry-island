import { useCallback, useEffect, useRef, useState } from "react";
import { islandSettleDelay } from "../../lib/islandMotion.ts";
import {
  getBatterySaver,
  getBatteryStatus,
  getDarkMode,
  getKeepAwake,
  getMicMute,
  getNightLight,
  getPowerMode,
  getRadioStates,
  getSystemMute,
  runSessionAction,
  setBatterySaver,
  setDarkMode,
  setKeepAwake,
  setMicMute,
  setNightLight,
  setPowerMode,
  setRadioState,
  setSystemMute,
} from "./api.ts";
import { setDoNotDisturb, useDoNotDisturb, useDoNotDisturbUntil } from "./doNotDisturbStore.ts";
import { publishKeepAwake, setKeepAwakeUntil, useKeepAwakeUntil } from "./keepAwakeStore.ts";
import type { BatterySaverState, BatteryStatus, PowerMode, RadioStates, RadioToggle, SessionAction } from "./types.ts";

/** How often the switches are read again while the page is open, so a change made in Windows shows. */
const POLL_MS = 2500;
/** How long an error stays on the page. */
const ERROR_MS = 5000;

/** What a read has found; `undefined` is "not read yet", `null` is "this PC has none". */
type Reading<T> = T | null | undefined;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The switches of the Controls page besides the two sliders: the radios, the mutes, Night light, dark
 * mode, keeping the PC awake, the power mode and the battery, and the one-press actions. They are read when the page opens and every few seconds after; a
 * change shows at once and is put back, with the reason, if Windows refuses it. A switch being
 * changed is not overwritten by a read that started before the change.
 */
export function useDeviceControls(active: boolean) {
  const [radios, setRadios] = useState<Reading<RadioStates>>(undefined);
  const [nightLight, setNightLightState] = useState<Reading<boolean>>(undefined);
  const [muted, setMuted] = useState<Reading<boolean>>(undefined);
  const [powerMode, setPowerModeState] = useState<Reading<PowerMode>>(undefined);
  const [battery, setBattery] = useState<Reading<BatteryStatus>>(undefined);
  const [saver, setSaver] = useState<Reading<BatterySaverState>>(undefined);
  const [micMuted, setMicMutedState] = useState<Reading<boolean>>(undefined);
  const [darkMode, setDarkModeState] = useState<Reading<boolean>>(undefined);
  const [keepAwake, setKeepAwakeState] = useState<boolean | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  // Shared with the island, which reads it for its pop-ups too (doNotDisturbStore).
  const doNotDisturb = useDoNotDisturb();
  const doNotDisturbUntil = useDoNotDisturbUntil();
  const keepAwakeUntil = useKeepAwakeUntil();
  useEffect(() => {
    if (keepAwake !== undefined) publishKeepAwake(keepAwake);
  }, [keepAwake]);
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
    void read("nightLight", getNightLight, setNightLightState);
    void read("mute", getSystemMute, setMuted);
    void read("powerMode", getPowerMode, setPowerModeState);
    void read("battery", getBatteryStatus, setBattery);
    void read("saver", getBatterySaver, setSaver);
    void read("mic", getMicMute, setMicMutedState);
    void read("darkMode", getDarkMode, setDarkModeState);
    void read("keepAwake", getKeepAwake, setKeepAwakeState);
  }, []);

  // Whether the switches were read before, so the page already has something to show.
  const hasRead = useRef(false);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const isCancelled = () => cancelled;
    // Each answer redraws the page: reopening shows the last ones until the island has settled.
    const first = window.setTimeout(() => {
      hasRead.current = true;
      refresh(isCancelled);
    }, hasRead.current ? islandSettleDelay() : 0);
    const timer = window.setInterval(() => refresh(isCancelled), POLL_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active, refresh]);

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

  const toggleMicMute = useCallback(() => {
    if (typeof micMuted !== "boolean") return;
    change("mic", micMuted, !micMuted, setMicMutedState, () => setMicMute(!micMuted));
  }, [change, micMuted]);

  const toggleDarkMode = useCallback(() => {
    if (typeof darkMode !== "boolean") return;
    change("darkMode", darkMode, !darkMode, setDarkModeState, () => setDarkMode(!darkMode));
  }, [change, darkMode]);

  const toggleKeepAwake = useCallback(() => {
    if (keepAwake === undefined) return;
    setKeepAwakeUntil(null);
    change("keepAwake", keepAwake, !keepAwake, setKeepAwakeState, () => setKeepAwake(!keepAwake));
  }, [change, keepAwake]);

  /** Stay awake from now, for `minutes` or until switched off. */
  const startKeepAwake = useCallback(
    (minutes?: number) => {
      if (keepAwake === undefined) return;
      setKeepAwakeUntil(minutes ? Date.now() + minutes * 60_000 : null);
      if (!keepAwake) change("keepAwake", keepAwake, true, setKeepAwakeState, () => setKeepAwake(true));
    },
    [change, keepAwake],
  );
  const toggleDoNotDisturb = useCallback(() => {
    if (typeof doNotDisturb === "boolean") setDoNotDisturb(!doNotDisturb).catch(fail);
  }, [doNotDisturb, fail]);
  /** Do not disturb from now, for `minutes` or until switched off. */
  const startDoNotDisturb = useCallback((minutes?: number) => void setDoNotDisturb(true, minutes).catch(fail), [fail]);

  const runAction = useCallback((action: SessionAction) => void runSessionAction(action).catch(fail), [fail]);

  return {
    readings: { radios, nightLight, muted, micMuted, darkMode, keepAwake, doNotDisturb, keepAwakeUntil, doNotDisturbUntil, powerMode, battery, saver },
    actions: { toggleRadio, toggleBatterySaver, toggleNightLight, toggleMute, toggleMicMute, toggleDarkMode, toggleKeepAwake, toggleDoNotDisturb, startKeepAwake, startDoNotDisturb, runAction },
    choosePowerMode,
    error,
  };
}

export type DeviceReadings = ReturnType<typeof useDeviceControls>["readings"];
export type DeviceActions = ReturnType<typeof useDeviceControls>["actions"];
