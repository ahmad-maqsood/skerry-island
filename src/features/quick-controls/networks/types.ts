/** A Bluetooth device. Mirrors `BluetoothDeviceEntry` in src-tauri/src/device_status/bluetooth_pairing.rs. */
export type BluetoothDeviceEntry = {
  id: string;
  name: string;
  paired: boolean;
  connected: boolean;
};
