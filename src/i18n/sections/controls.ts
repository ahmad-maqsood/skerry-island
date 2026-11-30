export type ControlsText = {
  /** The tab's name. */
  title: string;
  volume: string;
  brightness: string;
  wifi: string;
  bluetooth: string;
  nightLight: string;
  mute: string;
  batterySaver: string;
  on: string;
  off: string;
  muted: string;
  soundOn: string;
  /** The line under a tile that opens a Windows Settings page instead of switching something. */
  openSettings: string;
  charging: string;
  pluggedIn: string;
  onBattery: string;
  powerMode: string;
  powerModes: { efficiency: string; balanced: string; performance: string };
  /** Shown while the radios have not been read yet. */
  loading: string;
};

export const en: ControlsText = {
  title: "Controls",
  volume: "Volume",
  brightness: "Brightness",
  wifi: "Wi-Fi",
  bluetooth: "Bluetooth",
  nightLight: "Night light",
  mute: "Mute",
  batterySaver: "Battery saver",
  on: "On",
  off: "Off",
  muted: "Muted",
  soundOn: "Sound on",
  openSettings: "Open settings",
  charging: "Charging",
  pluggedIn: "Plugged in",
  onBattery: "On battery",
  powerMode: "Power mode",
  powerModes: { efficiency: "Battery", balanced: "Balanced", performance: "Performance" },
  loading: "…",
};
