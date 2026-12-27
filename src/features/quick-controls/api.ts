import { invoke } from "@tauri-apps/api/core";
import type { BatterySaverState, BatteryStatus, PowerMode, RadioStates, RadioToggle, SessionAction } from "./types.ts";

// get_system_volume and set_system_volume in src-tauri/src/media_control/mod.rs: the level is 0.0 to 1.0.
export function getSystemVolume(): Promise<number> {
  return invoke<number>("get_system_volume");
}

/** Sets the system volume and resolves to the level now in effect. */
export function setSystemVolume(level: number): Promise<number> {
  return invoke<number>("set_system_volume", { level });
}

// get_brightness and set_brightness in src-tauri/src/brightness/mod.rs: a percentage, or null on a
// display that does not report one (a desktop PC, an external monitor).
export function getBrightness(): Promise<number | null> {
  return invoke<number | null>("get_brightness");
}

export function setBrightness(percent: number): Promise<void> {
  return invoke<void>("set_brightness", { percent });
}

// get_system_mute and set_system_mute in src-tauri/src/media_control/mod.rs.
export function getSystemMute(): Promise<boolean> {
  return invoke<boolean>("get_system_mute");
}

/** Mutes or unmutes the system output and resolves to whether it is muted now. */
export function setSystemMute(muted: boolean): Promise<boolean> {
  return invoke<boolean>("set_system_mute", { muted });
}

// get_do_not_disturb and set_do_not_disturb in src-tauri/src/device_status/mod.rs: Windows' own switch,
// null where it cannot be read.
export function getDoNotDisturb(): Promise<boolean | null> {
  return invoke<boolean | null>("get_do_not_disturb");
}

export function setDoNotDisturb(on: boolean): Promise<void> {
  return invoke<void>("set_do_not_disturb", { on });
}

// get_radio_states and set_radio_state in src-tauri/src/device_status/mod.rs.
export function getRadioStates(): Promise<RadioStates> {
  return invoke<RadioStates>("get_radio_states");
}

export function setRadioState(kind: RadioToggle, on: boolean): Promise<void> {
  return invoke<void>("set_radio_state", { kind, on });
}

// get_battery_saver and set_battery_saver in src-tauri/src/device_status/mod.rs: null on a PC without a battery.
export function getBatterySaver(): Promise<BatterySaverState | null> {
  return invoke<BatterySaverState | null>("get_battery_saver");
}

export function setBatterySaver(on: boolean): Promise<void> {
  return invoke<void>("set_battery_saver", { on });
}

// get_night_light and set_night_light in src-tauri/src/device_status/mod.rs: null where it cannot be switched here.
export function getNightLight(): Promise<boolean | null> {
  return invoke<boolean | null>("get_night_light");
}

export function setNightLight(on: boolean): Promise<void> {
  return invoke<void>("set_night_light", { on });
}

// get_power_mode and set_power_mode in src-tauri/src/device_status/mod.rs: null where Windows has no power mode setting.
export function getPowerMode(): Promise<PowerMode | null> {
  return invoke<PowerMode | null>("get_power_mode");
}

export function setPowerMode(mode: PowerMode): Promise<void> {
  return invoke<void>("set_power_mode", { mode });
}

// get_dark_mode and set_dark_mode in src-tauri/src/device_status/mod.rs: null where Windows keeps no theme choice.
export function getDarkMode(): Promise<boolean | null> {
  return invoke<boolean | null>("get_dark_mode");
}

export function setDarkMode(on: boolean): Promise<void> {
  return invoke<void>("set_dark_mode", { on });
}

// get_mic_mute and set_mic_mute in src-tauri/src/device_status/mod.rs: null on a PC without a microphone.
export function getMicMute(): Promise<boolean | null> {
  return invoke<boolean | null>("get_mic_mute");
}

export function setMicMute(muted: boolean): Promise<void> {
  return invoke<void>("set_mic_mute", { muted });
}

// get_keep_awake and set_keep_awake in src-tauri/src/device_status/mod.rs.
export function getKeepAwake(): Promise<boolean> {
  return invoke<boolean>("get_keep_awake");
}

export function setKeepAwake(on: boolean): Promise<void> {
  return invoke<void>("set_keep_awake", { on });
}

// run_session_action in src-tauri/src/device_status/mod.rs.
export function runSessionAction(action: SessionAction): Promise<void> {
  return invoke<void>("run_session_action", { action });
}

// get_battery_status in src-tauri/src/system_monitor/mod.rs: null on a PC without a battery.
export function getBatteryStatus(): Promise<BatteryStatus | null> {
  return invoke<BatteryStatus | null>("get_battery_status");
}
