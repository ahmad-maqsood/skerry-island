import type { TileId } from "./controlsLayout.ts";

/** Windows' power mode slider. Mirrors `PowerMode` in src-tauri/src/device_status/power_mode.rs. */
export type PowerMode = "efficiency" | "balanced" | "performance";

/** The radios a switch can set. Mirrors `RadioToggle` in src-tauri/src/device_status/radios.rs. */
export type RadioToggle = "wifi" | "bluetooth";

/** Whether each radio is on; null where the PC has none. Mirrors `RadioStates` in src-tauri/src/device_status/radios.rs. */
export type RadioStates = { wifi: boolean | null; bluetooth: boolean | null };

/** The one-press tiles. Mirrors `SessionAction` in src-tauri/src/device_status/mod.rs. */
export type SessionAction = "screenshot" | "screenOff" | "lock";

/** Battery Saver, and whether it can be switched now (only on battery). Mirrors `BatterySaverState` in src-tauri/src/device_status/battery_saver.rs. */
export type BatterySaverState = { on: boolean; canSwitch: boolean };

/** The battery as the Controls page shows it. Mirrors `BatterySnapshot` in src-tauri/src/system_monitor/models.rs. */
export type BatteryStatus = {
  hasBattery: boolean;
  isCharging: boolean;
  isPluggedIn: boolean;
  percent: number;
  remainingSeconds: number | null;
};

/** What the Controls tab shows. The sliders and the power mode bar only show where the PC has what they set. */
export type ControlsSettings = {
  /** The tiles in order, or `null` until the user picks their own (controlsLayout.ts). */
  tiles: TileId[] | null;
  showBrightness: boolean;
  showVolume: boolean;
  showPowerMode: boolean;
};

export const DEFAULT_CONTROLS_SETTINGS: ControlsSettings = {
  tiles: null,
  showBrightness: true,
  showVolume: true,
  showPowerMode: true,
};
