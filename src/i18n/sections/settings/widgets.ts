export type SettingsWidgetsText = {
  title: string;
  /** Beside the folded group's title while something in it is switched on. */
  badgeOn: string;
  clock: string;
  nowPlaying: string;
  nowPlayingHint: string;
  nowPlayingEmpty: string;
  previousTrack: string;
  playPause: string;
  nextTrack: string;
  focus: string;
  focusHint: string;
  focusPhaseFocus: string;
  focusPhaseBreak: string;
  focusStart: string;
  focusPause: string;
  focusReset: string;
  focusSkip: string;
  focusNoTasks: string;
  focusEdit: string;
  focusDone: string;
  focusMinutes: string;
  focusLength: string;
  breakLength: string;
  focusAppliesNext: string;
  /** Focus rounds finished, beside the phase name. */
  focusRounds: (count: number) => string;
  note: string;
  noteHint: string;
  noteEmpty: string;
  notePlaceholder: string;
  clockHint: string;
  footer: string;
  clockSize: string;
  clockSizeHint: string;
  clockSizeUnit: string;
  clockColor: string;
  clockColorHint: string;
  clockColorAuto: string;
  clockColorCustom: string;
  clockCustomColor: string;
  /** The clock widget's day and month names, in capitals on the widget. */
  clockNames: { weekdays: string[]; months: string[] };
};

export const en: SettingsWidgetsText = {
  title: "Widgets",
  badgeOn: "On",
  clock: "Clock",
  nowPlaying: "Now playing",
  nowPlayingHint: "Cover, controls and the current lyric line on your desktop. Lyrics follow your Music settings.",
  nowPlayingEmpty: "Nothing is playing.",
  previousTrack: "Previous track",
  playPause: "Play or pause",
  nextTrack: "Next track",
  focus: "Focus and tasks",
  focusHint: "A focus timer with breaks (25 and 5 minutes unless changed), and the first three todos you have still to do, on your desktop. Todos are changed in the island.",
  focusPhaseFocus: "Focus",
  focusPhaseBreak: "Break",
  focusStart: "Start the timer",
  focusPause: "Pause the timer",
  focusReset: "Restart this round",
  focusSkip: "Skip to the next round",
  focusNoTasks: "No todos to do.",
  focusEdit: "Edit the lengths",
  focusDone: "Done",
  focusMinutes: "min",
  focusLength: "Focus length",
  breakLength: "Break length",
  focusAppliesNext: "The running round keeps its length.",
  focusRounds: (count) => (count === 1 ? "1 round" : `${count} rounds`),
  note: "Sticky note",
  noteHint: "One pinned note on your desktop. Click it there to write, or write it here or under Todos, Notes in the island.",
  noteEmpty: "Nothing pinned yet. Click here to write a note.",
  notePlaceholder: "Sticky note",
  clockHint: "The weekday, date and time on your desktop. Drag it anywhere.",
  clockSize: "Clock size",
  clockSizeHint: "How wide the clock is on the desktop, in pixels. The height follows.",
  clockSizeUnit: "px",
  clockColor: "Clock colour",
  clockColorHint: "Auto follows the wallpaper behind the clock. Custom keeps the colour you pick.",
  clockColorAuto: "Auto",
  clockColorCustom: "Custom",
  clockCustomColor: "Custom colour",
  footer: "Widgets sit on the desktop, under your windows, and use extra power only while switched on.",
  clockNames: {
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
};
