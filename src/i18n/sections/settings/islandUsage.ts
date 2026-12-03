export type SettingsIslandUsageText = {
  title: string;
  footer: string;
  memory: string;
  memoryHint: string;
  cpu: string;
  cpuHint: string;
  processes: string;
  processesHint: string;
  unavailable: string;
};

export const en: SettingsIslandUsageText = {
  title: "Island resource use",
  footer: "Measured only while this page is open, every 2 seconds.",
  memory: "Memory",
  memoryHint: "The island, its web view processes and its plugins, together, counted as Task Manager counts them",
  cpu: "Processor",
  cpuHint: "Share of your whole processor in use by the island right now",
  processes: "Processes",
  processesHint: "How many processes make up the island",
  unavailable: "Couldn't read the island's resource use.",
};
