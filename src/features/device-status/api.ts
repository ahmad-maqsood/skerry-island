import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

/** A Bluetooth device that is connected now. Corresponds to BluetoothDeviceInfo in src-tauri/src/device_status/bluetooth.rs. */
export type BluetoothDeviceInfo = {
  id: string;
  name: string;
};

// get_connected_bluetooth_devices in src-tauri/src/device_status/mod.rs.
export function getConnectedBluetoothDevices(): Promise<BluetoothDeviceInfo[]> {
  return invoke<BluetoothDeviceInfo[]>("get_connected_bluetooth_devices");
}

// get_airplane_mode in src-tauri/src/device_status/mod.rs: null on a PC with no airplane mode setting.
export function getAirplaneMode(): Promise<boolean | null> {
  return invoke<boolean | null>("get_airplane_mode");
}

// get_caps_lock in src-tauri/src/device_status/mod.rs: whether Caps Lock is switched on.
export function getCapsLock(): Promise<boolean> {
  return invoke<boolean>("get_caps_lock");
}

// The event names in src-tauri/src/device_status/watch.rs.
const VOLUME_EVENT = "system-volume-changed";
const BRIGHTNESS_EVENT = "display-brightness-changed";
const CAPS_LOCK_EVENT = "caps-lock-changed";
const LOST_EVENT = "device-watch-lost";

/** Which levels Windows reports changes of. Corresponds to DeviceWatch in src-tauri/src/device_status/watch.rs. */
export type DeviceWatch = { volume: boolean; brightness: boolean };

export function watchDeviceLevels(): Promise<DeviceWatch> {
  return invoke<DeviceWatch>("watch_device_levels");
}

export function setCapsLockWatch(enabled: boolean): Promise<void> {
  return invoke<void>("set_caps_lock_watch", { enabled });
}

/** The system volume, 0.0 to 1.0, each time it changes. */
export function onVolumeChanged(handle: (level: number) => void): Promise<UnlistenFn> {
  return listen<number>(VOLUME_EVENT, (event) => handle(event.payload));
}

/** The built-in display's brightness in percent, each time it changes. */
export function onBrightnessChanged(handle: (percent: number) => void): Promise<UnlistenFn> {
  return listen<number>(BRIGHTNESS_EVENT, (event) => handle(event.payload));
}

export function onCapsLockChanged(handle: (on: boolean) => void): Promise<UnlistenFn> {
  return listen<boolean>(CAPS_LOCK_EVENT, (event) => handle(event.payload));
}

/** A listener on the Rust side stopped: that level has to be polled again. */
export function onDeviceWatchLost(handle: (source: keyof DeviceWatch) => void): Promise<UnlistenFn> {
  return listen<keyof DeviceWatch>(LOST_EVENT, (event) => handle(event.payload));
}
