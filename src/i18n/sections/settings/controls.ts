export type SettingsControlsText = {
  /** The page's group of switches for the sliders and the power mode bar. */
  visibleGroup: string;
  showBrightness: string;
  showVolume: string;
  showPowerMode: string;
  /** The footer: the tiles are chosen on the tab itself. */
  hint: string;
};

export const en: SettingsControlsText = {
  visibleGroup: "Sliders and bar",
  showBrightness: "Brightness slider",
  showVolume: "Volume slider",
  showPowerMode: "Power mode",
  hint: "To add, remove or reorder the tiles, press Edit controls on the Controls tab. The brightness slider only shows on a laptop's built-in screen.",
};
