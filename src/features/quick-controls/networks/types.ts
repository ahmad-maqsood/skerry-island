/** How a Wi-Fi network is secured. Mirrors `WifiSecurity` in src-tauri/src/device_status/wifi_networks.rs. */
export type WifiSecurity = "open" | "personal" | "enterprise" | "unsupported";

/** A Wi-Fi network in range. Mirrors `WifiNetwork` in src-tauri/src/device_status/wifi_networks.rs. */
export type WifiNetwork = {
  ssid: string;
  /** Signal quality, 0 to 100. */
  signal: number;
  security: WifiSecurity;
  connected: boolean;
  /** Windows has a saved profile (and so the password) for it. */
  known: boolean;
};

/** A Bluetooth device. Mirrors `BluetoothDeviceEntry` in src-tauri/src/device_status/bluetooth_pairing.rs. */
export type BluetoothDeviceEntry = {
  id: string;
  name: string;
  paired: boolean;
  connected: boolean;
};
