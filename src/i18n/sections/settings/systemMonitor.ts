export type SettingsSystemMonitorText = {
  samplingGroup: string;
  refreshInterval: string;
  refreshIntervalDesc: string;
  interval1s: string;
  interval2s: string;
  interval5s: string;
  networkSpeedUnit: string;
  networkSpeedUnitDesc: string;
  unitBytes: string;
  unitBits: string;
  collapsedGroup: string;
  collapsedHint: string;
  showCollapsedChip: string;
  showCollapsedChipDesc: string;
  chipStyle: string;
  chipStyleDesc: string;
  chipStyleText: string;
  chipStyleRing: string;
  cardsGroup: string;
  showCpu: string;
  showMemory: string;
  showDisk: string;
  showNetwork: string;
  showWifi: string;
  privacyGroup: string;
  privacyHint: string;
  privacyIndicator: string;
  privacyIndicatorDesc: string;
};

export const en: SettingsSystemMonitorText = {
  samplingGroup: "Updates & units",
  refreshInterval: "Update every",
  refreshIntervalDesc: "How often the figures update while you can see them.",
  interval1s: "1s",
  interval2s: "2s",
  interval5s: "5s",
  networkSpeedUnit: "Network speed unit",
  networkSpeedUnitDesc: "Show download and upload speeds in bytes or bits.",
  unitBytes: "Bytes/s",
  unitBits: "Bits/s",
  collapsedGroup: "Collapsed island",
  collapsedHint: "The collapsed CPU chip can also be dragged or arranged under Collapsed island → On the island.",
  showCollapsedChip: "Show CPU use on the collapsed island",
  showCollapsedChipDesc: "Shows how busy the processor is right now.",
  chipStyle: "Display style",
  chipStyleDesc: "Show it as text or as a ring.",
  chipStyleText: "Text (CPU 24%)",
  chipStyleRing: "Ring",
  cardsGroup: "Cards to show",
  showCpu: "Processor (CPU)",
  showMemory: "Memory (RAM)",
  showDisk: "Storage (drives)",
  showNetwork: "Network speed",
  showWifi: "Wi-Fi & Connection",
  privacyGroup: "Privacy",
  privacyHint: "Read from the Windows privacy settings on this PC. Nothing is recorded or sent anywhere.",
  privacyIndicator: "Microphone and camera dot",
  privacyIndicatorDesc: "Show a dot on the collapsed island while an app is using your microphone or camera.",
};
