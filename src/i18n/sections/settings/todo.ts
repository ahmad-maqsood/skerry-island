export type SettingsTodoText = {
  collapsedTitle: string;
  rotateTodos: string;
  showTodoCount: string;
  showTodoCountDescription: string;
  rotationMode: string;
  switchMode: string;
  scrollMode: string;
  rotationSeconds: string;
  scrollSpeed: string;
  scrollSpeedValue: (value: number) => string;
  timerTitle: string;
  focusTimer: string;
  focusTimerDescription: string;
  quietWhileFocusing: string;
  quietWhileFocusingDescription: string;
  timerReminder: string;
  timerReminderDescription: string;
  timerReminderSound: string;
  dragToReorder: string;
  dragToReorderDescription: string;
  title: string;
  carryOverIncomplete: string;
  visibleRows: string;
};


export const en: SettingsTodoText = {
  collapsedTitle: "Collapsed island",
  rotateTodos: "Rotate todos",
  showTodoCount: "Show the todo count",
  showTodoCountDescription: "The collapsed island says how many todos are left while none is running",
  rotationMode: "Rotation mode",
  switchMode: "Switch",
  scrollMode: "Scroll",
  rotationSeconds: "Time per todo",
  scrollSpeed: "Scroll speed",
  scrollSpeedValue: (value) => `${value} px/s`,
  timerTitle: "Focus timer",
  focusTimer: "Use the focus timer",
  focusTimerDescription: "Start runs a countdown and tells you when time is up. Use the watch button beside it to change the length",
  quietWhileFocusing: "Quiet while focusing",
  quietWhileFocusingDescription: "App notifications do not pop up on the island while a round runs. They wait in Messages, and the island sums them up afterwards. Windows still shows its own.",
  timerReminder: "Remind before the end",
  timerReminderDescription: "Pick how many minutes before the end to be reminded. The collapsed island shows a notice and the todo flashes red.",
  timerReminderSound: "Play a sound with the reminder",
  dragToReorder: "Drag to reorder",
  dragToReorderDescription: "Hold the handle on the right of a todo and drag it up or down",
  title: "Todo list",
  carryOverIncomplete: "Move unfinished todos to the next day",
  visibleRows: "Visible rows",
};
