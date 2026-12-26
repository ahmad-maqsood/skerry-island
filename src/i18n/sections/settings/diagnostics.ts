export type SettingsDiagnosticsText = {
  title: string;
  enable: string;
  enableHint: string;
  file: string;
  fileHint: (size: string) => string;
  open: string;
  clear: string;
};


export const en: SettingsDiagnosticsText = {
  title: "Troubleshooting",
  enable: "Record a log",
  enableHint: "If something goes wrong, turn this on, repeat the problem, then attach the log file to your report. Nothing is sent automatically",
  file: "Log file",
  fileHint: (size) => `${size} now, about 10 MB at most`,
  open: "Open folder",
  clear: "Clear",
};
