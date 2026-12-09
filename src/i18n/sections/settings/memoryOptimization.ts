export type SettingsMemoryOptimizationText = {
  title: string;
  enable: string;
  enableHint: string;
  footer: string;
};

export const en: SettingsMemoryOptimizationText = {
  title: "Memory optimization",
  enable: "Optimize memory use",
  enableHint: "Hides the cat and the dog on the open island's floor, which animate for as long as the island is open, to use less CPU and memory. Their own switches stay as they are, so they come back when this is turned off.",
  footer: "Off by default. Try turning it on if the island feels slow.",
};
