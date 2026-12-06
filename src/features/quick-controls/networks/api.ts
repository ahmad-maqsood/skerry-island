import { invoke } from "@tauri-apps/api/core";
import type { BluetoothDeviceEntry, WifiNetwork } from "./types.ts";

/**
 * What `list_wifi_networks` and `connect_wifi_network` fail with when Windows refuses to show networks
 * to the app (Location is off). Mirrors `LOCATION_DENIED` in src-tauri/src/win32/wifi_networks.rs.
 */
export const WIFI_LOCATION_DENIED = "wifi-location-denied";

// open_location_settings in src-tauri/src/device_status/mod.rs opens Windows' Location privacy page.
export function openLocationSettings(): Promise<void> {
  return invoke<void>("open_location_settings");
}

// The Wi-Fi commands are in src-tauri/src/device_status/mod.rs. `rescan` asks the adapter to look again first.
export function listWifiNetworks(rescan: boolean): Promise<WifiNetwork[]> {
  return invoke<WifiNetwork[]>("list_wifi_networks", { rescan });
}

/** Connects, saving the network for next time. A known network needs no password. */
export function connectWifiNetwork(ssid: string, password: string | null): Promise<void> {
  return invoke<void>("connect_wifi_network", { ssid, password });
}

export function disconnectWifi(): Promise<void> {
  return invoke<void>("disconnect_wifi");
}

export function forgetWifiNetwork(ssid: string): Promise<void> {
  return invoke<void>("forget_wifi_network", { ssid });
}

// The Bluetooth commands are in src-tauri/src/device_status/mod.rs.
export function listPairedBluetoothDevices(): Promise<BluetoothDeviceEntry[]> {
  return invoke<BluetoothDeviceEntry[]>("list_paired_bluetooth_devices");
}

/** Looks for devices in range that are not paired yet; takes a few seconds. */
export function scanNearbyBluetoothDevices(): Promise<BluetoothDeviceEntry[]> {
  return invoke<BluetoothDeviceEntry[]>("scan_nearby_bluetooth_devices");
}

export function pairBluetoothDevice(id: string): Promise<void> {
  return invoke<void>("pair_bluetooth_device", { id });
}

export function connectBluetoothDevice(id: string, name: string): Promise<void> {
  return invoke<void>("connect_bluetooth_device", { id, name });
}

export function forgetBluetoothDevice(id: string): Promise<void> {
  return invoke<void>("forget_bluetooth_device", { id });
}
