/** Windows' power mode slider. Mirrors `PowerMode` in src-tauri/src/device_status/power_mode.rs. */
export type PowerMode = "efficiency" | "balanced" | "performance";

/** The radios a switch can set. Mirrors `RadioToggle` in src-tauri/src/device_status/radios.rs. */
export type RadioToggle = "wifi" | "bluetooth";

/** Whether each radio is on; null where the PC has none. Mirrors `RadioStates` in src-tauri/src/device_status/radios.rs. */
export type RadioStates = { wifi: boolean | null; bluetooth: boolean | null };

/** The Windows Settings pages the Controls page opens (`settings_uri` in src-tauri/src/device_status/mod.rs). */
export type WindowsSettingsPage = "nightLight" | "hotspot" | "batterySaver";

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

/** Which of the page's controls show. The two sliders show wherever the PC has what they set. */
export type ControlsSettings = {
  showWifi: boolean;
  showBluetooth: boolean;
  showHotspot: boolean;
  showNightLight: boolean;
  showMute: boolean;
  showBattery: boolean;
  showPowerMode: boolean;
};

export const DEFAULT_CONTROLS_SETTINGS: ControlsSettings = {
  showWifi: true,
  showBluetooth: true,
  showHotspot: true,
  showNightLight: true,
  showMute: true,
  showBattery: true,
  showPowerMode: true,
};
