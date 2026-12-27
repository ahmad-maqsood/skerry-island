export type SettingsLayoutText = {
  title: string;
  opacity: string;
  launchAtStartup: string;
  alwaysShowOnDesktop: string;
  alwaysShowOnDesktopHint: string;
  showMinimizeButton: string;
  showMinimizeButtonHint: string;
  minimizeUntilClick: string;
  minimizeUntilClickHint: string;
  autoTuck: string;
  autoTuckHint: string;
  /** Game mode: quiet while a full-screen app (usually a game) is in front. */
  gameTitle: string;
  gameHide: string;
  gameHideHint: string;
  gameExceptions: string;
  gameExceptionsHint: string;
  gameExceptionsEmpty: string;
  gameQuiet: string;
  gameQuietHint: string;
  resetToDefault: string;
};


export const en: SettingsLayoutText = {
  title: "Size & position",
  opacity: "Opacity",
  launchAtStartup: "Launch at startup",
  alwaysShowOnDesktop: "Stay visible on an empty desktop",
  alwaysShowOnDesktopHint: "While no window is open, the collapsed island stays on screen, even if it was tucked. It tucks again as soon as any window opens.",
  showMinimizeButton: "Show minimize button",
  showMinimizeButtonHint: "Adds a button to the collapsed and open island that tucks it away.",
  minimizeUntilClick: "Stay tucked until clicked",
  minimizeUntilClickHint: "After you press minimize, hovering leaves the island tucked. A pop-up still slides it out and back.",
  autoTuck: "Tuck to the edge when idle",
  autoTuckHint: "After a while without use, the collapsed island slides up to the top of the screen and shows only an edge. Switch it off to keep the island always displayed, or turn on the \"Always display\" control on the Controls tab (add it from Edit controls if you don't see it).",
  gameTitle: "Game mode",
  gameHide: "Hide island in games",
  gameHideHint: "While a full-screen game, video or slideshow fills the island's screen, the island is hidden. It comes back when you leave.",
  gameExceptions: "Keep the island over",
  gameExceptionsHint: "Switch on an app, such as a video player, to leave the island showing while it is full screen.",
  gameExceptionsEmpty: "Apps you use in full screen are listed here, ready to switch on.",
  gameQuiet: "Quiet in full screen",
  gameQuietHint: "While a full-screen game, video or slideshow is in front, the island doesn't open on hover, take the focus or pop up messages.",
  resetToDefault: "Reset to default",
};
