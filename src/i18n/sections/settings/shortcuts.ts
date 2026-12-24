export type SettingsShortcutsText = {
  globalHint: string;
  openTranslation: string;
  translationShortcutEnabled: string;
  taken: (shortcut: string, owner: string) => string;
  /** Windows refused the keys; `kept` is the shortcut still in use, when there is one. */
  registerFailed: (shortcut: string, kept?: string) => string;
  reset: (shortcut: string) => string;
  /** Another program's global hotkey took the keys while recording. */
  takenElsewhere: string;
  music: { playPause: string; previous: string; next: string };
  clear: string;
  unassigned: string;
  /** Settings → Shortcuts → Minimize the island. */
  hide: { title: string; enable: string; enableHint: (shortcut: string) => string; keys: string; footer: string };
  /** Settings → Shortcuts → Hide the island. */
  visibility: SettingsShortcutsText["hide"];
};


export const en: SettingsShortcutsText = {
  music: { playPause: "Play / pause", previous: "Previous track", next: "Next track" },
  clear: "Clear shortcut",
  unassigned: "Not set",
  hide: {
    title: "Minimize the island",
    enable: "Minimize shortcut",
    enableHint: (shortcut) => `Press ${shortcut} in any program to minimize the island to the top edge, and again to bring it back.`,
    keys: "Minimize the island",
    footer: "The shortcut or a click on the tucked island brings it back. Hovering over it leaves it there; a pop-up slides it out and then back.",
  },
  visibility: {
    title: "Hide the island",
    enable: "Hide / show shortcut",
    enableHint: (shortcut) => `Press ${shortcut} in any program to hide the island, and again to show it.`,
    keys: "Hide or show the island",
    footer: "A hidden island can also be shown from the notification area icon.",
  },
  globalHint: "These work in any program. Click a button, then press a new key combination; Esc cancels.",
  openTranslation: "Open quick translation",
  translationShortcutEnabled: "Enable translation shortcut",
  taken: (shortcut, owner) => `${shortcut} is already used by "${owner}". Choose another.`,
  registerFailed: (shortcut, kept) =>
    `${shortcut} could not be set as a global shortcut; another program may be using it. Choose another.${kept ? ` Still using ${kept}.` : ""}`,
  reset: (shortcut) => `Reset to default (${shortcut})`,
  takenElsewhere: "That combination belongs to another program (pressing it switched to another window, such as a music player or chat app), so it was not recorded. Choose another.",
};
