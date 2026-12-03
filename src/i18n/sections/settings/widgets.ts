export type SettingsWidgetsText = {
  title: string;
  /** Beside the folded group's title while something in it is switched on. */
  badgeOn: string;
  clock: string;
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
  note: "Sticky note",
  noteHint: "One pinned note on your desktop. Write it here or under Todos, Notes in the island.",
  noteEmpty: "Nothing pinned yet. Write a note in the island under Todos, Notes.",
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
