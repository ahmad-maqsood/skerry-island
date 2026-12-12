export type CommonText = {
  decrease: string;
  increase: string;
  close: string;
  retry: string;
  refresh: string;
  clear: string;
  saved: string;
  connecting: string;
  noMessages: string;
  /** Shown when a whole window failed to draw (components/WindowErrorBoundary.tsx). */
  windowErrorTitle: string;
  windowErrorHint: string;
  windowErrorReload: string;
};


export const en: CommonText = {
  decrease: "Decrease",
  increase: "Increase",
  close: "Close",
  retry: "Retry",
  refresh: "Refresh",
  clear: "Clear",
  saved: "Saved",
  connecting: "Connecting",
  noMessages: "No messages",
  windowErrorTitle: "Skerry ran into a problem.",
  windowErrorHint: "Reloading this window usually fixes it. Your todos and settings are not affected.",
  windowErrorReload: "Reload",
};
