import { invoke } from "@tauri-apps/api/core";
import type { BluetoothDeviceEntry } from "./types.ts";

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
