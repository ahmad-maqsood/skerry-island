import type { BluetoothDeviceEntry, WifiNetwork } from "./types.ts";

/** Signal quality (0 to 100) as 1 to 4 bars. */
export function signalBars(signal: number): 1 | 2 | 3 | 4 {
  if (signal >= 75) return 4;
  if (signal >= 50) return 3;
  if (signal >= 25) return 2;
  return 1;
}

/** Pressing a network: connect at once, ask for a password first, or leave it to Windows. */
export type WifiAction = "connect" | "askPassword" | "windows";

export function wifiAction(network: WifiNetwork): WifiAction {
  if (network.connected) return "connect";
  if (network.known || network.security === "open") return "connect";
  return network.security === "personal" ? "askPassword" : "windows";
}

/** WPA passwords are 8 to 63 characters; a 64 digit hex string is a raw key. */
export function isValidWifiPassword(password: string): boolean {
  if (password.length >= 8 && password.length <= 63) return true;
  return /^[0-9a-fA-F]{64}$/.test(password);
}

/** Connected first, then saved, then by signal. */
export function sortWifi(networks: WifiNetwork[]): WifiNetwork[] {
  const rank = (n: WifiNetwork) => (n.connected ? 0 : n.known ? 1 : 2);
  return [...networks].sort((a, b) => rank(a) - rank(b) || b.signal - a.signal || a.ssid.localeCompare(b.ssid));
}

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
