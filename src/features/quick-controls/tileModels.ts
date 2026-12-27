import type { LucideIcon } from "lucide-react";
import {
  BatteryCharging, BatteryFull, BellOff, Bluetooth, BluetoothOff, Camera, Coffee, Leaf, Lock, Mic, MicOff, Moon, MonitorOff,
  Music2, Pin, SunMoon, Volume2, VolumeX, Wifi, WifiOff,
} from "lucide-react";
import type { ControlsText } from "../../i18n/sections/controls.ts";
import type { TimedTileId } from "./DurationFlyout.tsx";
import type { TileId } from "./controlsLayout.ts";
import type { DeviceActions, DeviceReadings } from "./useDeviceControls.ts";

/** What one tile shows and does. */
export type TileModel = {
  icon: LucideIcon;
  title: string;
  detail: string;
  tone: "blue" | "purple" | "amber" | "green" | "neutral";
  on: boolean;
  /** False for a tile that does something once rather than switching. */
  toggles?: boolean;
  /** A switch Windows will not let anyone set right now: shown faded. */
  unavailableNow?: boolean;
  onPress?: () => void;
  /** Wi-Fi and Bluetooth: opens their flyout. */
  onExpand?: () => void;
  expandLabel?: string;
};

/** A tile's name and resting icon, as the editor lists it. */
export function tileFace(id: TileId, t: ControlsText): { icon: LucideIcon; title: string } {
  const icons: Record<TileId, LucideIcon> = {
    wifi: Wifi, bluetooth: Bluetooth, nightLight: Moon, batterySaver: Leaf, mute: VolumeX, battery: BatteryFull,
    keepAwake: Coffee, darkMode: SunMoon, micMute: MicOff, screenshot: Camera, screenOff: MonitorOff, lock: Lock,
    music: Music2, doNotDisturb: BellOff, alwaysDisplay: Pin,
  };
  return { icon: icons[id], title: t.tiles[id] };
}

/** The "Always display" switch: the island's own "Tuck to the edge when idle" setting, the other way round. */
export type AlwaysDisplayControl = { on: boolean; onToggle: () => void };

/** The tile as it is now. A switch not read yet shows "…" and waits. The music tile has its own component (MusicTile). */
export function tileModel(id: Exclude<TileId, "music">, readings: DeviceReadings, actions: DeviceActions, t: ControlsText, openFlyout?: (id: "bluetooth" | TimedTileId) => void, alwaysDisplay?: AlwaysDisplayControl, minutesLeft: Partial<Record<TimedTileId, number | null>> = {}): TileModel {
  const { radios, nightLight, muted, micMuted, darkMode, keepAwake, doNotDisturb, battery, saver } = readings;
  const state = (value: boolean | null | undefined, on: string = t.on, off: string = t.off) =>
    typeof value === "boolean" ? (value ? on : off) : t.loading;
  const toggle = (value: boolean | null | undefined, press: () => void) => (typeof value === "boolean" ? press : undefined);
  const { icon, title } = tileFace(id, t);
  // The two switches that can end by themselves: an arrow picks how long, and the time left shows.
  const timed = (tile: TimedTileId, value: boolean | null | undefined) => {
    const left = minutesLeft[tile];
    return {
      detail: value && left ? t.duration.left(left) : state(value),
      onExpand: openFlyout && typeof value === "boolean" ? () => openFlyout(tile) : undefined,
      expandLabel: t.duration.choose(title),
    };
  };

  switch (id) {
    case "wifi":
    case "bluetooth": {
      const value = radios?.[id];
      const offIcon = id === "wifi" ? WifiOff : BluetoothOff;
      return { icon: value === false ? offIcon : icon, title, detail: state(value), tone: "blue", on: value === true, onPress: toggle(value, () => actions.toggleRadio(id)),
        // Only Bluetooth has a list to open; the Wi-Fi tile is a plain switch.
        onExpand: openFlyout && id === "bluetooth" && typeof value === "boolean" ? () => openFlyout("bluetooth") : undefined, expandLabel: t.networks.expand(title) };
    }
    case "nightLight":
      return { icon, title, detail: state(nightLight), tone: "amber", on: nightLight === true, onPress: toggle(nightLight, actions.toggleNightLight) };
    case "batterySaver": {
      // Windows only lets Battery Saver be switched on battery power.
      const canSwitch = saver?.canSwitch === true;
      const detail = !saver ? t.loading : canSwitch || saver.on ? state(saver.on) : t.onBatteryOnly;
      return { icon, title, detail, tone: "amber", on: saver?.on === true, unavailableNow: Boolean(saver) && !canSwitch, onPress: canSwitch ? actions.toggleBatterySaver : undefined };
    }
    case "mute":
      return { icon: muted === false ? Volume2 : icon, title, detail: state(muted, t.muted, t.soundOn), tone: "neutral", on: muted === true, onPress: toggle(muted, actions.toggleMute) };
    case "micMute":
      return { icon: micMuted === false ? Mic : icon, title, detail: state(micMuted, t.muted, t.micOn), tone: "purple", on: micMuted === true, onPress: toggle(micMuted, actions.toggleMicMute) };
    case "battery": {
      if (!battery) return { icon, title, detail: t.loading, tone: "green", on: false };
      const detail = battery.isCharging ? t.charging : battery.isPluggedIn ? t.pluggedIn : t.onBattery;
      return { icon: battery.isCharging ? BatteryCharging : icon, title: `${battery.percent}%`, detail, tone: "green", on: battery.isPluggedIn || battery.isCharging };
    }
    case "keepAwake":
      return { icon, title, ...timed("keepAwake", keepAwake), tone: "amber", on: keepAwake === true, onPress: toggle(keepAwake, actions.toggleKeepAwake) };
    case "darkMode":
      return { icon, title, detail: state(darkMode), tone: "purple", on: darkMode === true, onPress: toggle(darkMode, actions.toggleDarkMode) };
    case "doNotDisturb":
      return { icon, title, ...timed("doNotDisturb", doNotDisturb), tone: "purple", on: doNotDisturb === true, onPress: toggle(doNotDisturb, actions.toggleDoNotDisturb) };
    case "alwaysDisplay":
      return { icon, title, detail: state(alwaysDisplay?.on), tone: "blue", on: alwaysDisplay?.on === true, onPress: alwaysDisplay?.onToggle };
    case "screenshot":
      return { icon, title, detail: t.screenshotHint, tone: "neutral", on: false, toggles: false, onPress: () => actions.runAction("screenshot") };
    case "screenOff":
      return { icon, title, detail: t.screenOffHint, tone: "neutral", on: false, toggles: false, onPress: () => actions.runAction("screenOff") };
    case "lock":
      return { icon, title, detail: t.lockHint, tone: "neutral", on: false, toggles: false, onPress: () => actions.runAction("lock") };
  }
}
