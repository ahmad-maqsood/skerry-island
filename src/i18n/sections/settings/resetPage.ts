/** What "Reset page" says, and for each page what the reset leaves alone (windows/settings/pageDefaults.ts). */
export type SettingsResetPageText = {
  label: string;
  confirm: string;
  cancel: string;
  hints: {
    behavior: string;
    shortcuts: string;
    collapsed: string;
    todos: string;
    music: string;
    translation: string;
    clipboard: string;
    messages: string;
    system: string;
    controls: string;
  };
};

export const en: SettingsResetPageText = {
  label: "Reset page",
  confirm: "Reset",
  cancel: "Cancel",
  hints: {
    behavior: "Every setting on this page goes back to its default.",
    shortcuts: "The hide, minimize and music shortcuts go back to their defaults. Clipboard and translation keys have their own reset buttons.",
    collapsed: "Item order, size, the clock, weather, pixel pets and the privacy dot go back to a fresh install's. Appearance settings are kept.",
    todos: "Every todo option goes back to its default. Your todos and the save folder are kept.",
    music: "Switches, lyrics options and shortcuts go back to their defaults. The player order and saved lyric offsets are kept.",
    translation: "The shortcut, language and service go back to their defaults. Your API key and custom service are kept.",
    clipboard: "Clipboard and file shelf options go back to their defaults. Your history, files, and how much history is kept are untouched.",
    messages: "Pop-ups and previews go back to their defaults, muted apps are unmuted and message text is shown. Windows' notification access is untouched.",
    system: "Every system monitor option goes back to its default.",
    controls: "Every control shows again, in the default order.",
  },
};
