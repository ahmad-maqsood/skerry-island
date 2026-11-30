export type SettingsControlsText = {
  /** The page's group of switches for what the Controls tab shows. */
  visibleGroup: string;
  showWifi: string;
  showBluetooth: string;
  showHotspot: string;
  showNightLight: string;
  showMute: string;
  showBattery: string;
  showPowerMode: string;
  /** The footer: the two sliders are not listed because they show wherever the PC has what they set. */
  hint: string;
};

export const en: SettingsControlsText = {
  visibleGroup: "Visible controls",
  showWifi: "Wi-Fi",
  showBluetooth: "Bluetooth",
  showHotspot: "Hotspot",
  showNightLight: "Night light",
  showMute: "Mute",
  showBattery: "Battery saver",
  showPowerMode: "Power mode",
  hint: "The volume and brightness sliders always show where the PC has them (brightness only on a laptop's built-in screen). Night light opens its Windows Settings page.",
};
