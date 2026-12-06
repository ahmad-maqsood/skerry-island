import type { BluetoothDeviceEntry } from "./types.ts";

/** Connected first, then the rest by name. Devices with no name are left out. */
export function sortBluetooth(devices: BluetoothDeviceEntry[]): BluetoothDeviceEntry[] {
  return devices
    .filter((d) => d.name.trim() !== "")
    .sort((a, b) => Number(b.connected) - Number(a.connected) || a.name.localeCompare(b.name));
}

/** The nearby list without what is already paired. */
export function unpairedNearby(nearby: BluetoothDeviceEntry[], paired: BluetoothDeviceEntry[]): BluetoothDeviceEntry[] {
  const known = new Set(paired.map((d) => d.id));
  return sortBluetooth(nearby.filter((d) => !known.has(d.id) && !d.paired));
}
