export type SettingsAdvancedText = {
  /** Heading of the note at the top of Settings → Advanced. */
  resourceNoticeTitle: string;
  /** Body of that note: the features below cost RAM and CPU, so switch them off first when troubleshooting. */
  resourceNotice: string;
};

export const en: SettingsAdvancedText = {
  resourceNoticeTitle: "Higher RAM and CPU use",
  resourceNotice: "Turning on the features on this page increases RAM and CPU use. If you notice lag or crashes, try switching these off first.",
};
